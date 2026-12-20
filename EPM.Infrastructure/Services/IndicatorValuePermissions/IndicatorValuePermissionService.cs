using Core.Application.Abstractions;
using Core.Application.Abstractions.Authorization.PublicService;
using Core.Shared.Enums.Authorization;
using Core.Shared.Results;
using EPM.Application.Abstractions.IndicatorValuePermissions;
using EPM.Application.DTOs.IndicatorValuePermissions;
using EPM.Domain.Entities;
using EPM.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace EPM.Infrastructure.Services.IndicatorValuePermissions;

public class IndicatorValuePermissionService : IIndicatorValuePermissionService
{
    private const string ResourceKey = "epm.indicatorvalue";

    private readonly IAuthorizationPublicService _auth;
    private readonly IRepository<EpmDbContext, Indicator, Guid> _indicators;
    private readonly ILogger<IndicatorValuePermissionService> _logger;

    public IndicatorValuePermissionService(
        IAuthorizationPublicService auth,
        IRepository<EpmDbContext, Indicator, Guid> indicators,
        ILogger<IndicatorValuePermissionService> logger)
    {
        _auth = auth;
        _indicators = indicators;
        _logger = logger;
    }

    // ═══════════ List ═══════════

    public async Task<PagedResult<IndicatorValuePermissionDto>> GetListAsync(
        string? searchText, int? take, int? skip, CancellationToken ct = default)
    {
        var result = await _auth.GetPermissionsAsync(
            new PublicGetPermissionsQuery(
                ResourceKey: ResourceKey,
                SearchText: searchText,
                Take: take,
                Skip: skip),
            ct);

        // ─── resolve indicator titles برای Direct mode ───
        var indicatorIds = result.Items
            .Where(p => p.Rules.Count == 1 &&
                        !string.IsNullOrEmpty(p.Rules[0].FieldName) &&
                        p.Rules[0].FieldName == "FkIndicatorId" &&
                        !string.IsNullOrEmpty(p.Rules[0].Value))
            .Select(p => Guid.TryParse(p.Rules[0].Value, out var g) ? (Guid?)g : null)
            .Where(g => g.HasValue)
            .Select(g => g!.Value)
            .Distinct()
            .ToList();

        var indicatorTitles = new Dictionary<Guid, string>();
        if (indicatorIds.Any())
        {
            var q = await _indicators.AsQueryable();
            var list = await q
                .Where(i => indicatorIds.Contains(i.Id))
                .Select(i => new { i.Id, i.Title })
                .ToListAsync(ct);
            foreach (var i in list)
                indicatorTitles[i.Id] = i.Title ?? string.Empty;
        }

        var dtos = result.Items
            .Select(p => MapToDto(p, indicatorTitles))
            .ToList();

        return new PagedResult<IndicatorValuePermissionDto>(dtos, result.TotalCount);
    }

    public async Task<IndicatorValuePermissionDto?> GetByIdAsync(
        Guid id, CancellationToken ct = default)
    {
        var p = await _auth.GetPermissionByIdAsync(id, ct);
        if (p == null) return null;

        var indicatorTitles = new Dictionary<Guid, string>();
        if (p.Rules.Count == 1 &&
            !string.IsNullOrEmpty(p.Rules[0].FieldName) &&
            p.Rules[0].FieldName == "FkIndicatorId" &&
            Guid.TryParse(p.Rules[0].Value, out var indId))
        {
            var q = await _indicators.AsQueryable();
            var found = await q.Where(i => i.Id == indId).Select(i => i.Title).FirstOrDefaultAsync(ct);
            if (found != null) indicatorTitles[indId] = found;
        }

        return MapToDto(p, indicatorTitles);
    }

    // ═══════════ Create ═══════════

    public async Task<Guid> CreateAsync(
        CreateIndicatorValuePermissionCommand cmd, CancellationToken ct = default)
    {
        // ۱. resource id
        var resourceId = await _auth.GetResourceIdByKeyAsync(ResourceKey, ct);
        if (resourceId == null)
            throw new InvalidOperationException(
                $"Resource «{ResourceKey}» در ماژول Authorization تعریف نشده است.");

        // ۲. assignee
        var assigneeId = await _auth.GetOrCreateAssigneeAsync(
            cmd.AssigneeType, cmd.AssigneeId, ct);

        // ۳. build rules بر اساس Mode
        var rules = BuildRulesForMode(cmd.Mode, cmd.IndicatorId,
            cmd.ConditionField, cmd.ConditionJoin, cmd.ConditionOperator, cmd.ConditionValue);

        // ۴. create
        var request = new PublicCreatePermissionRequest(
            ResourceId: resourceId.Value,
            AssigneeId: assigneeId,
            Action: cmd.Action,
            Effect: cmd.Effect,
            Rules: rules,
            EffectiveFrom: cmd.EffectiveFrom,
            ExpiresAt: cmd.ExpiresAt,
            IsActive: cmd.IsActive,
            Description: cmd.Description);

        return await _auth.CreatePermissionAsync(request, ct);
    }

    // ═══════════ Update ═══════════

    public async Task<bool> UpdateAsync(
        UpdateIndicatorValuePermissionCommand cmd, CancellationToken ct = default)
    {
        var rules = BuildRulesForMode(cmd.Mode, cmd.IndicatorId,
            cmd.ConditionField, cmd.ConditionJoin, cmd.ConditionOperator, cmd.ConditionValue);

        var request = new PublicUpdatePermissionRequest(
            PermissionId: cmd.Id,
            Effect: cmd.Effect,
            Rules: rules,   // همیشه replace — Mode ممکن است عوض شده
            EffectiveFrom: cmd.EffectiveFrom,
            ExpiresAt: cmd.ExpiresAt,
            IsActive: cmd.IsActive,
            Description: cmd.Description);

        return await _auth.UpdatePermissionAsync(request, ct);
    }

    // ═══════════ Delete ═══════════

    public Task<bool> DeleteAsync(Guid id, CancellationToken ct = default) =>
        _auth.DeletePermissionAsync(id, ct);

    // ═══════════ Mapping ═══════════

    private static IndicatorValuePermissionDto MapToDto(
        PublicPermissionDto p,
        Dictionary<Guid, string> indicatorTitles)
    {
        var dto = new IndicatorValuePermissionDto
        {
            Id = p.Id,
            AssigneeType = p.AssigneeType,
            AssigneeId = p.AssigneeId,
            Effect = p.Effect,
            Action = p.Action,
            IsActive = p.IsActive,
            EffectiveFrom = p.EffectiveFrom,
            ExpiresAt = p.ExpiresAt,
            Description = p.Description,
            IsValid = p.IsActive
                && (!p.ExpiresAt.HasValue || p.ExpiresAt > DateTime.UtcNow)
                && (!p.EffectiveFrom.HasValue || p.EffectiveFrom <= DateTime.UtcNow),
        };

        // ─── parse Mode از rules ───
        if (p.Rules.Count == 0)
        {
            dto.Mode = "Custom";
            return dto;
        }
        if (p.Rules.Count > 1)
        {
            dto.Mode = "Custom";
            return dto;
        }

        var rule = p.Rules[0];

        if (rule.Operator != ComparisonOperator.Equal)
        {
            dto.Mode = "Custom";
            return dto;
        }

        // ─── Direct: local rule with FkIndicatorId ───
        if (string.IsNullOrEmpty(rule.JoinEntity) && rule.FieldName == "FkIndicatorId")
        {
            dto.Mode = "Direct";
            if (Guid.TryParse(rule.Value, out var indId))
            {
                dto.IndicatorId = indId;
                dto.IndicatorTitle = indicatorTitles.TryGetValue(indId, out var t) ? t : null;
            }
            return dto;
        }

        // ─── Conditional ───
        dto.Mode = "Conditional";
        dto.ConditionField = rule.FieldName;
        dto.ConditionJoin = rule.JoinEntity;
        dto.ConditionOperator = rule.Operator.ToString();
        dto.ConditionValue = rule.Value;
        return dto;
    }

    private static List<PublicRuleInput> BuildRulesForMode(
        string mode,
        Guid? indicatorId,
        string? conditionField,
        string? conditionJoin,
        string? conditionOperator,
        string? conditionValue)
    {
        // ─── Direct: 1 rule (FkIndicatorId = X) ───
        if (string.Equals(mode, "Direct", StringComparison.OrdinalIgnoreCase))
        {
            if (!indicatorId.HasValue || indicatorId == Guid.Empty)
                throw new InvalidOperationException("برای حالت Direct، انتخاب شاخص الزامی است.");

            return new List<PublicRuleInput>
            {
                new(
                    FieldName: "FkIndicatorId",
                    Operator: ComparisonOperator.Equal,
                    Value: indicatorId.Value.ToString(),
                    LogicalOperator: null,
                    GroupOrder: null,
                    JoinLocalKey: null,
                    JoinForeignKey: null,
                    JoinEntity: null),
            };
        }

        // ─── Conditional: 1 rule ───
        if (string.Equals(mode, "Conditional", StringComparison.OrdinalIgnoreCase))
        {
            if (string.IsNullOrWhiteSpace(conditionField))
                throw new InvalidOperationException("برای حالت Conditional، انتخاب فیلد شرط الزامی است.");
            if (conditionValue == null)
                throw new InvalidOperationException("برای حالت Conditional، مقدار شرط الزامی است.");

            var op = Enum.TryParse<ComparisonOperator>(conditionOperator, out var parsed)
                ? parsed
                : ComparisonOperator.Equal;

            var hasJoin = !string.IsNullOrWhiteSpace(conditionJoin);

            return new List<PublicRuleInput>
            {
                new(
                    FieldName: conditionField,
                    Operator: op,
                    Value: conditionValue,
                    LogicalOperator: null,
                    GroupOrder: null,
                    JoinLocalKey: hasJoin ? "FkIndicatorId" : null,
                    JoinForeignKey: hasJoin ? "Id" : null,
                    JoinEntity: hasJoin ? conditionJoin : null),
            };
        }

        throw new InvalidOperationException(
            $"Mode نامعتبر: «{mode}». مقادیر مجاز: Direct، Conditional.");
    }
}