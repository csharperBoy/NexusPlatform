using Authorization.Application.Interfaces.Service;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Application.Abstractions.HR;
using Core.Application.Abstractions.Identity.PublicService;
using Core.Application.Abstractions.People;
using Core.Application.Context;
using Core.Application.Helper;
using Core.Application.Provider;
using Core.Domain.Enums;
using Core.Shared.DTOs.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace Authorization.Application.Provider;

public class UserDataContextProvider : IUserDataContextProvider
{
    private const string CacheKeyPrefix = "auth:usercontext:";
    private static readonly TimeSpan CacheTtl = TimeSpan.FromMinutes(5);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IHttpContextAccessor _httpContext;
    private readonly UserDataContext _userDataContext;
    private readonly ICachePublicService _cacheService;
    private readonly ILogger<UserDataContextProvider> _logger;

    public UserDataContextProvider(
        UserDataContext userDataContext,
        IHttpContextAccessor httpContext,
        ILogger<UserDataContextProvider> logger,
        ICachePublicService cacheService,
        IServiceScopeFactory scopeFactory)
    {
        _httpContext = httpContext;
        _userDataContext = userDataContext;
        _logger = logger;
        _cacheService = cacheService;
        _scopeFactory = scopeFactory;
    }

    // ═══════════════════ HTTP Flow ═══════════════════

    public async Task SetUserData(CancellationToken ct)
    {
        var userId = ExtractUserIdFromHttpContext();
        if (userId == Guid.Empty)
        {
            _userDataContext.ApplyFrom(UserDataContext.Empty());
            return;
        }
        await SetUserData(userId, ct);
    }

    // ═══════════════════ Background Flow ═══════════════════

    public async Task SetUserData(Guid userId, CancellationToken ct)
    {
        var snapshot = await BuildAsync(userId, ct);
        _userDataContext.ApplyFrom(snapshot);
    }

    // ═══════════════════ Snapshot Builder (cache + parallel) ═══════════════════

    public async Task<UserDataContext> BuildAsync(Guid userId, CancellationToken ct)
    {
        if (userId == Guid.Empty)
            return UserDataContext.Empty();

        var cacheKey = $"{CacheKeyPrefix}{userId}";

        // ─── Try cache ───
        try
        {
            var cached = await _cacheService.GetAsync<CachedUserContext>(cacheKey);
            if (cached != null)
            {
                _logger.LogDebug("BuildAsync: cache HIT for userId={UserId}", userId);
                return ToContext(cached);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "BuildAsync: cache read failed for userId={UserId}. Falling back to DB.", userId);
        }

        // ─── Build from DB ───
        _logger.LogInformation("BuildAsync: loading user context from DB for userId={UserId}", userId);
        var snapshot = await BuildFromDbAsync(userId, ct);

        // ─── Cache (best effort) ───
        try
        {
            await _cacheService.SetAsync(cacheKey, snapshot, CacheTtl);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "BuildAsync: cache write failed for userId={UserId}", userId);
        }

        return ToContext(snapshot);
    }

    public async Task<UserDataContext> GetAsync(CancellationToken ct)
    {
        var userId = ExtractUserIdFromHttpContext();
        return await BuildAsync(userId, ct);
    }

    // ═══════════════════ Parallel DB Loading ═══════════════════

    private async Task<CachedUserContext> BuildFromDbAsync(Guid userId, CancellationToken ct)
    {
        // ─── Batch 1: 4 independent queries (each with its own scope/DbContext) ───
        var userPermTask = SafeInScopeAsync<IUserPublicService, Guid>(
            svc => svc.GetUserPermissionAssigneeIdAsync(userId), Guid.Empty);
        var partyIdTask = SafeInScopeAsync<IUserPublicService, Guid?>(
            svc => svc.GetPartyId(userId), null);
        var roleIdsTask = SafeInScopeAsync<IRolePublicService, List<Guid>>(
            svc => svc.GetAllUserRolesId(userId), new List<Guid>());
        var rolePermIdsTask = SafeInScopeAsync<IRolePublicService, List<Guid>>(
            svc => svc.GetAllUserRolesPermissionAssigneeId(userId), new List<Guid>());

        await Task.WhenAll(userPermTask, partyIdTask, roleIdsTask, rolePermIdsTask);

        var userPermissionAssigneeId = await userPermTask;
        var partyId = await partyIdTask;
        var roleIds = await roleIdsTask ?? new List<Guid>();
        var rolePermissionAssigneeIds = await rolePermIdsTask ?? new List<Guid>();

        // ─── Batch 2: 2 queries (depend on partyId) ───
        Guid? personId = null;
        Guid? partyPermissionAssigneeId = null;

        if (partyId.HasValue && partyId.Value != Guid.Empty && ModuleHelper.IsActive(ModuleEnum.People))
        {
            var personTask = SafeInScopeAsync<IPersonPublicService, Guid?>(
                svc => svc.GetNaturalPersonIdAsync(partyId), null);
            var partyPermTask = SafeInScopeAsync<IPersonPublicService, Guid?>(
                svc => svc.GetPartyPermissionAssigneeIdAsync(partyId), null);

            await Task.WhenAll(personTask, partyPermTask);
            personId = await personTask;
            partyPermissionAssigneeId = await partyPermTask;
        }

        // ─── Batch 3: employmentId (depend on personId) ───
        Guid? employmentId = null;
        if (personId.HasValue && personId.Value != Guid.Empty && ModuleHelper.IsActive(ModuleEnum.HR))
        {
            employmentId = await SafeInScopeAsync<IEmploymentPublicService, Guid?>(
                svc => svc.GetEmploymentId(personId), null);
        }

        // ─── Batch 4: 3 queries (depend on employmentId) ───
        List<Guid>? postIds = null;
        List<Guid>? postPermissionAssigneeIds = null;
        List<Guid?>? orgIds = null;

        if (employmentId.HasValue && employmentId.Value != Guid.Empty)
        {
            var postIdsTask = SafeInScopeAsync<IPostPublicService, List<Guid>>(
                svc => svc.GetEmploymentPostsId(employmentId), null);
            var postPermTask = SafeInScopeAsync<IPostPublicService, List<Guid>>(
                svc => svc.GetEmploymentPostsPermissionAssigneeId(employmentId), null);
            var orgIdsTask = SafeInScopeAsync<IPostPublicService, List<Guid?>>(
                svc => svc.GetEmploymentOrganizeId(employmentId), null);

            await Task.WhenAll(postIdsTask, postPermTask, orgIdsTask);
            postIds = await postIdsTask;
            postPermissionAssigneeIds = await postPermTask;
            orgIds = await orgIdsTask;
        }

        // ─── Batch 5: permissions (single query, no parallelism needed) ───
        IEnumerable<PermissionDto> allPermissions = Enumerable.Empty<PermissionDto>();
        try
        {
            using var permScope = _scopeFactory.CreateScope();
            var permService = permScope.ServiceProvider.GetRequiredService<IPermissionInternalService>();

            var fetched = await permService.GetUserAllPermissionsAsync(
                userPermissionAssigneeId,
                partyPermissionAssigneeId,
                postPermissionAssigneeIds,
                rolePermissionAssigneeIds);
            allPermissions = fetched ?? Enumerable.Empty<PermissionDto>();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "BuildAsync: failed to load permissions for userId={UserId}. Using empty.", userId);
        }

        // TODO: expand orgIds to descendants via org chart service when available
        var orgIdsWithDescendants = orgIds?.ToArray() ?? Array.Empty<Guid?>();

        _logger.LogInformation(
            "BuildAsync: completed userId={UserId} permissions={PermCount} roles={RoleCount} posts={PostCount}",
            userId, allPermissions.Count(), roleIds.Count, postIds?.Count ?? 0);

        return new CachedUserContext(
            UserId: userId,
            UserPermissionAssigneeId: userPermissionAssigneeId,
            UserName: null,
            PartyId: partyId,
            PartyPermissionAssigneeId: partyPermissionAssigneeId,
            OrganizationUnitIds: orgIds?.ToArray() ?? Array.Empty<Guid?>(),
            OrganizationUnitIdsWithDescendants: orgIdsWithDescendants,
            PostIds: postIds?.ToArray() ?? Array.Empty<Guid>(),
            PostPermissionAssigneeIds: postPermissionAssigneeIds?.ToArray() ?? Array.Empty<Guid>(),
            RoleIds: roleIds.ToArray(),
            RolePermissionAssigneeIds: rolePermissionAssigneeIds.ToArray(),
            Permissions: allPermissions.ToArray());
    }

    // ═══════════════════ Helpers ═══════════════════

    /// <summary>
    /// اجرای امن یک عملیات دیتابیسی در یک Scope مستقل.
    /// هر فراخوانی یک DbContext جداگانه می‌گیرد، بنابراین اجرای موازی امن است.
    /// </summary>
    private async Task<TResult> SafeInScopeAsync<TService, TResult>(
        Func<TService, Task<TResult>> action,
        TResult fallback)
        where TService : notnull
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var svc = scope.ServiceProvider.GetRequiredService<TService>();
            return await action(svc);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "SafeInScopeAsync failed for {Service} — using fallback", typeof(TService).Name);
            return fallback;
        }
    }

    private static UserDataContext ToContext(CachedUserContext c)
    {
        return UserDataContext.Create(
            userId: c.UserId,
            userPermissionAssigneeId: c.UserPermissionAssigneeId,
            userName: c.UserName,
            partyId: c.PartyId,
            partyPermissionAssigneeId: c.PartyPermissionAssigneeId,
            organizationUnitIds: c.OrganizationUnitIds,
            postIds: c.PostIds,
            postPermissionAssigneeIds: c.PostPermissionAssigneeIds,
            roleIds: c.RoleIds,
            rolePermissionAssigneeIds: c.RolePermissionAssigneeIds,
            permissions: c.Permissions,
            organizationUnitIdsWithDescendants: c.OrganizationUnitIdsWithDescendants);
    }

    private Guid ExtractUserIdFromHttpContext()
    {
        var userIdStr = _httpContext.HttpContext?.User?
            .FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

        if (string.IsNullOrWhiteSpace(userIdStr)) return Guid.Empty;
        return Guid.TryParse(userIdStr, out var id) ? id : Guid.Empty;
    }
}