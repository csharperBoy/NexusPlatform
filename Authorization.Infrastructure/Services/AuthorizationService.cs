using Authorization.Domain.Entities;
using Authorization.Infrastructure.Data;   // ← DbContext namespace خودت
using Core.Application.Abstractions.Authorization.PublicService;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Application.Abstractions.HR;
using Core.Application.Abstractions.Identity.PublicService;
using Core.Application.Abstractions.People;
using Core.Shared.Enums.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Authorization.Infrastructure.Services;

public class AuthorizationService : IAuthorizationPublicService
{
    private readonly AuthorizationDbContext _db;
    private readonly ILogger<AuthorizationService> _logger;
    private readonly IUserPublicService _userService;
    private readonly IRolePublicService _roleService;
    private readonly IPostPublicService _postService;
    private readonly IPersonPublicService _personService;
    private readonly ICachePublicService _cacheService;
    public AuthorizationService(
        AuthorizationDbContext db,
        IUserPublicService userService,
        IRolePublicService roleService,
        IPostPublicService postService,
        IPersonPublicService personService,
            ICachePublicService cacheService,

        ILogger<AuthorizationService> logger)
    {
        _db = db;
        _logger = logger;
        _personService = personService;
        _postService = postService;
        _roleService = roleService;
        _userService = userService;
        _cacheService = cacheService;

    }
    public async Task<IReadOnlyList<Guid>> GetUserPermissionAssigneeIdsByPartyIdAsync(
    Guid partyId, CancellationToken ct = default)
    {
        return await _userService.GetUserPermissionAssigneeIdsByPartyIdAsync(partyId, ct);
    }
    // ═══════════ Assignee ═══════════

    public async Task<Guid> GetAssigneeAsync(
        AssigneeType type, Guid entityId, CancellationToken ct = default)
    {
        Guid? assigneeId = null;
        switch (type)
        {
            case AssigneeType.Party:
                assigneeId = await _personService.GetPartyPermissionAssigneeIdAsync(entityId);
                break;
            case AssigneeType.Post:
                assigneeId = await _postService.GetPostPermissionAssigneeIdAsync(entityId);
                break;
            case AssigneeType.Role:
                assigneeId = await _roleService.GetRolePermissionAssigneeIdAsync(entityId);
                break;
            case AssigneeType.User:
                assigneeId = await _userService.GetUserPermissionAssigneeIdAsync(entityId);
                break;
            default:
                break;
        }
        var existing = await _db.PermissionAssignees
            .FirstOrDefaultAsync(a => a.Id == assigneeId , ct);

        if (existing == null)
            throw new Exception("PermissionAssignees NotFound!!!");

        return existing.Id;
    }

    public async Task<Guid> ResolveAssigneeIdAsync(AssigneeType type, Guid assigneeId, CancellationToken ct = default)
    {
        Guid? entityId = null;
        switch (type)
        {
            case AssigneeType.Party:
                entityId = await _personService.ResolvePartyPermissionAssigneeIdAsync(assigneeId);
                break;
            case AssigneeType.Post:
                entityId = await _postService.ResolvePostPermissionAssigneeIdAsync(assigneeId);
                break;
            case AssigneeType.Role:
                entityId = await _roleService.ResolveRolePermissionAssigneeIdAsync(assigneeId);
                break;
            case AssigneeType.User:
                entityId = await _userService.ResolveUserPermissionAssigneeIdAsync(assigneeId);
                break;
            default:
                break;
        }
       
        if (entityId == null)
            throw new Exception("PermissionAssignees NotFound!!!");

        return (Guid)entityId;
    }
    // ═══════════ Resource ═══════════

    public async Task<Guid?> GetResourceIdByKeyAsync(string key, CancellationToken ct = default)
    {
        return await _db.Resources
            .Where(r => r.Key == key.Trim().ToLowerInvariant())
            .Select(r => (Guid?)r.Id)
            .FirstOrDefaultAsync(ct);
    }

    // ═══════════ Permission — Create ═══════════

    public async Task<Guid> CreatePermissionAsync(
        PublicCreatePermissionRequest req, CancellationToken ct = default)
    {
        // ─── generate code ───
        var results = await _db.Database
            .SqlQueryRaw<long>("SELECT NEXT VALUE FOR [authorization].[PermissionCodeSequence] AS [Value]")
            .ToArrayAsync(ct);

        var nextSeq = results[0];
        var code = $"P-{nextSeq:D5}";

        var permission = new Permission(
            resourceId: req.ResourceId,
            permissionAssigneeId: req.AssigneeId,
            action: req.Action,
            effect: req.Effect,
            effectiveFrom: req.EffectiveFrom,
            expiresAt: req.ExpiresAt,
            description: req.Description,
            createdBy: req.CreatedBy,
            code: code);   // ← NEW

        if (!req.IsActive) permission.Deactivate();

        if (req.Rules != null)
        {
            foreach (var r in req.Rules)
            {
                permission.Rules.Add(new PermissionRule(
                    _PermissionId: permission.Id,
                    _FieldName: r.FieldName,
                    _Operator: r.Operator,
                    _Value: r.Value,
                    _LogicalOperator: r.LogicalOperator,
                    _GroupOrder: r.GroupOrder,
                    _JoinLocalKey: r.JoinLocalKey,
                    _JoinForeignKey: r.JoinForeignKey,
                    _JoinEntity: r.JoinEntity));
            }
        }

        _db.Permissions.Add(permission);
        await _db.SaveChangesAsync(ct);
        await InvalidateUserContextCacheAsync();
        return permission.Id;
    }

    // ═══════════ Permission — Update ═══════════

    public async Task<bool> UpdatePermissionAsync(
        PublicUpdatePermissionRequest req, CancellationToken ct = default)
    {
        var permission = await _db.Permissions
            .Include(p => p.Rules)
            .FirstOrDefaultAsync(p => p.Id == req.PermissionId, ct);

        if (permission == null) return false;

        permission.ApplyChange(
            _effect: req.Effect,
            _EffectiveFrom: req.EffectiveFrom,
            _ExpiresAt: req.ExpiresAt,
            _IsActive: req.IsActive,
            _Description: req.Description);

        if (req.ModifiedBy != null)
        {
            permission.ModifiedBy = req.ModifiedBy;
            permission.ModifiedAt = DateTime.UtcNow;
        }

        // ─── replace rules اگر داده شده ───
        if (req.Rules != null)
        {
            _db.PermissionRules.RemoveRange(permission.Rules);
            permission.Rules.Clear();

            foreach (var r in req.Rules)
            {
                permission.Rules.Add(new PermissionRule(
                    _PermissionId: permission.Id,
                    _FieldName: r.FieldName,
                    _Operator: r.Operator,
                    _Value: r.Value,
                    _LogicalOperator: r.LogicalOperator,
                    _GroupOrder: r.GroupOrder,
                    _JoinLocalKey: r.JoinLocalKey,
                    _JoinForeignKey: r.JoinForeignKey,
                    _JoinEntity: r.JoinEntity));
            }
        }

        await _db.SaveChangesAsync(ct);
        await InvalidateUserContextCacheAsync();
        return true;
    }

    // ═══════════ Permission — Delete ═══════════

    public async Task<bool> DeletePermissionAsync(Guid permissionId, CancellationToken ct = default)
    {
        var permission = await _db.Permissions
            .Include(p => p.Rules)
            .FirstOrDefaultAsync(p => p.Id == permissionId, ct);

        if (permission == null) return false;

        _db.PermissionRules.RemoveRange(permission.Rules);
        _db.Permissions.Remove(permission);
        await _db.SaveChangesAsync(ct);
        await InvalidateUserContextCacheAsync();
        return true;
    }
    private async Task InvalidateUserContextCacheAsync()
    {
        try
        {
            await _cacheService.RemoveByPatternAsync("auth:usercontext:*");
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to invalidate user context cache");
        }
    }
    // ═══════════ Permission — Query ═══════════

    public async Task<PublicPermissionDto?> GetPermissionByIdAsync(
        Guid permissionId, CancellationToken ct = default)
    {
        var p = await _db.Permissions
            .Include(x => x.Rules)
            .Include(x => x.Resource)
            .FirstOrDefaultAsync(x => x.Id == permissionId, ct);

        return p == null ? null : MapPermission(p);
    }
    public async Task<PublicPagedResult<PublicPermissionDto>> GetPermissionsAsync(
    PublicGetPermissionsQuery q, CancellationToken ct = default)
    {

        var query = _db.Permissions
            .Include(x => x.Rules)
            .Include(x => x.Resource)
            .Include(x => x.PermissionAssignee)   // ← برای AssigneeType در mapper
            .AsQueryable();

        if (!string.IsNullOrEmpty(q.SearchText))
        {
            var term = q.SearchText.Trim().ToLowerInvariant();
            query = query.Where(p =>
                (p.Code != null && p.Code.ToLower().Contains(term)) ||
                (p.Description != null && p.Description.ToLower().Contains(term)));
        }

        if (q.ResourceId.HasValue)
            query = query.Where(p => p.FkResourceId == q.ResourceId.Value);

        if (!string.IsNullOrEmpty(q.ResourceKey))
        {
            var key = q.ResourceKey.Trim().ToLowerInvariant();
            query = query.Where(p => p.Resource.Key == key);
        }

        if (q.Action.HasValue)
            query = query.Where(p => p.Action == q.Action.Value);

        // ─── AssigneeIds (OR semantics: matches any of these IDs) ───
        if (q.AssigneeIds?.Count > 0)
        {
            var ids = q.AssigneeIds;
            query = query.Where(p => ids.Contains(p.FkPermissionAssigneeId));
        }

        // ─── Rule field filter (AND semantics with other filters) ───
        if (!string.IsNullOrEmpty(q.RuleFieldName) && q.RuleFieldValues?.Count > 0)
        {
            var fieldName = q.RuleFieldName;
            var values = q.RuleFieldValues;
            query = query.Where(p =>
                p.Rules.Any(r => r.FieldName == fieldName && values.Contains(r.Value!)));
        }

        var total = await query.CountAsync(ct);

        if (q.Skip.HasValue) query = query.Skip(q.Skip.Value);
        if (q.Take.HasValue) query = query.Take(q.Take.Value);

        var rows = await query
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync(ct);

        return new PublicPagedResult<PublicPermissionDto>(
            rows.Select(MapPermission).ToList(), total);
    }

    // ═══════════ Mapper ═══════════

    private static PublicPermissionDto MapPermission(Permission p) => new()
    {
        Id = p.Id,
        Code = p.Code,   // ← NEW
        ResourceId = p.FkResourceId,
        ResourceKey = p.Resource?.Key ?? string.Empty,
        AssigneeId = p.FkPermissionAssigneeId,
        AssigneeType = p.PermissionAssignee?.Type ?? AssigneeType.User,
        Action = p.Action,
        Effect = p.Effect,
        EffectiveFrom = p.EffectiveFrom,
        ExpiresAt = p.ExpiresAt,
        IsActive = p.IsActive,
        Description = p.Description,
        Rules = p.Rules.Select(r => new PublicRuleDto
        {
            FieldName = r.FieldName,
            Operator = r.Operator,
            Value = r.Value,
            LogicalOperator = r.LogicalOperator,
            GroupOrder = r.GroupOrder,
            JoinLocalKey = r.JoinLocalKey,
            JoinForeignKey = r.JoinForeignKey,
            JoinEntity = r.JoinEntity,
        }).ToList(),
    };

}