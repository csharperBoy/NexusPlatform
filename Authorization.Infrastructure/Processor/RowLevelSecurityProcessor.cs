using Authorization.Application.DTOs;
using Authorization.Application.DTOs.Resource;
using Authorization.Application.Interfaces;
using Authorization.Domain.Entities;
using Core.Application.Abstractions.Authorization.Processor;
using Core.Application.Abstractions.Caching;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Application.Context;
using Core.Domain.Attributes;
using Core.Domain.Common.EntityProperties;
using Core.Infrastructure.Hosted;
using Core.Shared.DTOs.Authorization;
using Core.Shared.Enums;
using Core.Shared.Enums.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System.Collections;
using System.Linq.Dynamic.Core;
using System.Linq.Expressions;
using System.Reflection;

namespace Authorization.Infrastructure.Processor;

public class RowLevelSecurityProcessor<TEntity> : IRowLevelSecurityProcessor<TEntity>
    where TEntity : class
{
    private readonly ICachePublicService _cacheService;
    private readonly ILogger<RowLevelSecurityProcessor<TEntity>> _logger;
    private readonly UserDataContext _scope;
    private readonly ApplicationLifetimeTracker _lifetimeTracker;
    private readonly IResourceMetadataProvider _metadataProvider;

    public RowLevelSecurityProcessor(
        ICachePublicService cacheService,
        ILogger<RowLevelSecurityProcessor<TEntity>> logger,
        UserDataContext scope,
        ApplicationLifetimeTracker lifetimeTracker,
        IResourceMetadataProvider metadataProvider)
    {
        _cacheService = cacheService;
        _logger = logger;
        _scope = scope;
        _lifetimeTracker = lifetimeTracker;
        _metadataProvider = metadataProvider;
    }

    // ═══════════════════════════════════════════════════════
    //  SetOwnerDefaults
    // ═══════════════════════════════════════════════════════

    public async Task SetOwnerDefaults(TEntity entity)
    {
        if (entity is not IOwnerableEntity scopedEntity) return;

        // فقط اگر null، set کن. Guid.Empty نگذار.
        if ((scopedEntity.OwnerPersonId == null || scopedEntity.OwnerPersonId == Guid.Empty)
            && _scope.PartyId.HasValue && _scope.PartyId.Value != Guid.Empty)
        {
            scopedEntity.SetPersonOwner(_scope.PartyId.Value);
        }

        if ((scopedEntity.OwnerOrganizationUnitId == null || scopedEntity.OwnerOrganizationUnitId == Guid.Empty)
            && _scope.OrganizationUnitIds?.FirstOrDefault() is Guid unitId && unitId != Guid.Empty)
        {
            scopedEntity.SetOrganizationUnitOwner(unitId);
        }

        if ((scopedEntity.OwnerPositionId == null || scopedEntity.OwnerPositionId == Guid.Empty)
            && _scope.PostIds?.FirstOrDefault() is Guid postId && postId != Guid.Empty)
        {
            scopedEntity.SetPositionOwner(postId);
        }

        if ((scopedEntity.OwnerUserId == null || scopedEntity.OwnerUserId == Guid.Empty)
            && _scope.UserId != Guid.Empty)
        {
            scopedEntity.SetUserOwner(_scope.UserId);
        }

        await Task.CompletedTask;
    }

    // ═══════════════════════════════════════════════════════
    //  ApplyFilter
    // ═══════════════════════════════════════════════════════

    public async Task<IQueryable<TEntity>> ApplyFilter(IQueryable<TEntity> query)
    {
        if (!_lifetimeTracker.IsStarted) return query;

        var attribute = typeof(TEntity).GetCustomAttribute<SecuredResourceAttribute>();
        if (attribute == null) return query;

        string resourceKey = attribute.ResourceKey?.ToLower() ?? typeof(TEntity).Name.ToLower();
        var metadata = _metadataProvider.GetMetadata(resourceKey);
        if (metadata == null) return query;

        if (metadata.useScope)
        {
            if (!typeof(IOwnerableEntity).IsAssignableFrom(typeof(TEntity)))
            {
                _logger.LogWarning(
                    "Resource {ResourceKey} has useScope=true but entity {Entity} is not IOwnerableEntity. Scope filter SKIPPED — this is a misconfiguration.",
                    resourceKey, typeof(TEntity).Name);
            }
            else
            {
                query = await ApplyScope(query);
            }
        }

        if (metadata.useDynamicFilter)
        {
            query = await ApplyPermissionRule(query);
        }

        return query;
    }

    // ═══════════════════════════════════════════════════════
    //  CheckPermissionAsync
    // ═══════════════════════════════════════════════════════

    public async Task CheckPermissionAsync(TEntity entity, PermissionAction action, DbContext? dbContext = null)
    {
        if (!_lifetimeTracker.IsStarted) return;

        if (typeof(TEntity) == typeof(Permission) || typeof(TEntity) == typeof(Resource))
            return;

        var resourceAttr = typeof(TEntity).GetCustomAttribute<SecuredResourceAttribute>();
        if (resourceAttr == null) return;

        if (resourceAttr.ResourceKey == "audit.auditlog" && action == PermissionAction.Create) return;

        var userId = _scope.UserId;
        if (userId == Guid.Empty) return;

        string resourceKey = resourceAttr.ResourceKey?.ToLower() ?? typeof(TEntity).Name.ToLower();
        var allPermissions = _scope.Permissions.ToList();

        // ─── ۱. Basic allow check ───
        var hasAllowPermission = allPermissions.Any(p =>
            p.ResourceKey.Equals(resourceKey, StringComparison.OrdinalIgnoreCase) &&
            (p.Action == PermissionAction.Full || p.Action == action) &&
            p.Effect == PermissionEffect.allow);

        if (!hasAllowPermission)
            throw new UnauthorizedAccessException(
                $"User does not have {action} permission on resource {resourceKey}.");

        var metadata = _metadataProvider.GetMetadata(resourceKey);

        // ─── ۲. Load navigations needed for scope/rules (اگر dbContext داد) ───
        if (dbContext != null && metadata != null)
        {
            await LoadNeededNavigations(entity, resourceKey, metadata, action, dbContext);
        }

        // ─── ۳. Scope check ───
        if (metadata?.useScope == true && entity is IOwnerableEntity ownerable)
        {
            var scope = await GetScopeForUser(resourceKey, action);
            if (scope != null)
            {
                bool allowed = IsEntityInScope(ownerable, scope);
                if (!allowed)
                    throw new UnauthorizedAccessException(
                        $"User does not have permission to {action} this record due to data scope restrictions.");
            }
        }

        // ─── ۴. Rules check (local rules only — joined rules enforced on Read) ───
        if (metadata?.useDynamicFilter == true)
        {
            var allowRules = await GetEffectiveRulesForResource(resourceKey, PermissionEffect.allow);
            var denyRules = await GetEffectiveRulesForResource(resourceKey, PermissionEffect.Deny);

            if (allowRules.Any() || denyRules.Any())
            {
                // Deny rules — local only
                var localDeny = denyRules.Where(r => string.IsNullOrEmpty(r.JoinEntity)).ToList();
                if (localDeny.Any() && EvaluateLocalRules(entity, localDeny))
                    throw new UnauthorizedAccessException($"User denied by rule.");

                // Allow rules — local only
                var localAllow = allowRules.Where(r => string.IsNullOrEmpty(r.JoinEntity)).ToList();
                if (allowRules.Any() && localAllow.Any())
                {
                    if (!EvaluateLocalRules(entity, localAllow))
                        throw new UnauthorizedAccessException($"User not allowed by rule.");
                }

                // Warn if joined rules exist (not enforced here)
                var joinedCount = allowRules.Count(r => !string.IsNullOrEmpty(r.JoinEntity))
                    + denyRules.Count(r => !string.IsNullOrEmpty(r.JoinEntity));
                if (joinedCount > 0)
                {
                    _logger.LogWarning(
                        "Cannot evaluate {Count} joined rule(s) for {Entity} {Action}. " +
                        "Joined rules are enforced on Read via ApplyFilter but not on Create/Update/Delete.",
                        joinedCount, typeof(TEntity).Name, action);
                }
            }
        }
    }

    // ═══════════════════════════════════════════════════════
    //  LoadNeededNavigations
    // ═══════════════════════════════════════════════════════

    private async Task LoadNeededNavigations(
        TEntity entity, string resourceKey, ResourceMetadataDto metadata,
        PermissionAction action, DbContext dbContext)
    {
        var navs = new HashSet<string>();

        // ─── scope join ───
        if (metadata.useScope)
        {
            var scope = await GetScopeForUser(resourceKey, action);
            if (!string.IsNullOrEmpty(scope?.JoinEntity))
                navs.Add(scope!.JoinEntity!);
        }

        // ─── rule joins ───
        if (metadata.useDynamicFilter)
        {
            var allowRules = await GetEffectiveRulesForResource(resourceKey, PermissionEffect.allow);
            var denyRules = await GetEffectiveRulesForResource(resourceKey, PermissionEffect.Deny);
            foreach (var r in allowRules.Concat(denyRules))
            {
                if (!string.IsNullOrEmpty(r.JoinEntity))
                    navs.Add(r.JoinEntity!);
            }
        }

        foreach (var nav in navs)
            await LoadNav(entity, nav, metadata, dbContext);
    }

    private async Task LoadNav(
        TEntity entity, string navName, ResourceMetadataDto metadata, DbContext dbContext)
    {
        var navProp = typeof(TEntity).GetProperty(navName);
        if (navProp == null) return;
        if (navProp.GetValue(entity) != null) return;

        var join = metadata.Joins.FirstOrDefault(j => j.NavigationName == navName);
        if (join == null) return;

        var fkProp = typeof(TEntity).GetProperty(join.CurrentKey);
        if (fkProp == null) return;
        var fkValue = fkProp.GetValue(entity);
        if (fkValue == null) return;

        var targetType = navProp.PropertyType;
        if (typeof(IEnumerable).IsAssignableFrom(targetType) && targetType != typeof(string))
            return; // collections skipped

        try
        {
            var related = await dbContext.FindAsync(targetType, new[] { fkValue });
            if (related != null)
                navProp.SetValue(entity, related);
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex,
                "Failed to load navigation {Nav} for {Entity}.", navName, typeof(TEntity).Name);
        }
    }

    // ═══════════════════════════════════════════════════════
    //  ApplyScope
    // ═══════════════════════════════════════════════════════

    private async Task<IQueryable<TEntity>> ApplyScope(IQueryable<TEntity> query)
    {
        if (typeof(TEntity) == typeof(Permission) || typeof(TEntity) == typeof(Resource))
            return query;

        var attribute = typeof(TEntity).GetCustomAttribute<SecuredResourceAttribute>();
        if (attribute == null) return query;

        var scope = await GetScopeForUser(attribute.ResourceKey);
        if (scope == null || scope.scope == ScopeType.None)
            return query.Where("false");

        if (scope.scope == ScopeType.All) return query;

        // ─── Join support ───
        if (!string.IsNullOrEmpty(scope.JoinEntity))
        {
            string joinPrefix = scope.JoinEntity!;

            switch (scope.scope)
            {
                case ScopeType.Unit:
                    if (_scope.OrganizationUnitIds?.Count > 0)
                        return query.Where($"{joinPrefix}.OwnerOrganizationUnitId in ( @0 )", _scope.OrganizationUnitIds);
                    return query.Where("false");

                case ScopeType.UnitAndBelow:
                    if (_scope.OrganizationUnitIdsWithDescendants?.Count > 0)
                        return query.Where($"{joinPrefix}.OwnerOrganizationUnitId in ( @0 )", _scope.OrganizationUnitIdsWithDescendants);
                    return query.Where("false");

                case ScopeType.Self:
                    return _scope.PartyId.HasValue
                        ? query.Where($"{joinPrefix}.OwnerPersonId == @0", _scope.PartyId)
                        : query.Where("false");

                case ScopeType.Account:
                    return query.Where($"{joinPrefix}.OwnerUserId == @0", _scope.UserId);

                default:
                    return query.Where("false");
            }
        }

        // ─── No join — self ───
        switch (scope.scope)
        {
            case ScopeType.Unit:
                return _scope.OrganizationUnitIds?.Count > 0
                    ? query.Where("OwnerOrganizationUnitId in ( @0 )", _scope.OrganizationUnitIds)
                    : query.Where("false");

            case ScopeType.UnitAndBelow:
                return _scope.OrganizationUnitIdsWithDescendants?.Count > 0
                    ? query.Where("OwnerOrganizationUnitId in ( @0 )", _scope.OrganizationUnitIdsWithDescendants)
                    : query.Where("false");

            case ScopeType.Self:
                return _scope.PartyId.HasValue
                    ? query.Where("OwnerPersonId == @0", _scope.PartyId)
                    : query.Where("false");

            case ScopeType.Account:
                return query.Where("OwnerUserId == @0", _scope.UserId);

            default:
                return query.Where("false");
        }
    }

    // ═══════════════════════════════════════════════════════
    //  GetScopeForUser
    // ═══════════════════════════════════════════════════════

    private async Task<ScopeDto?> GetScopeForUser(string resourceKey, PermissionAction action = PermissionAction.Read)
    {
        var cacheKey = $"auth:scope:{_scope.UserId}:{resourceKey.ToLower()}:{action}";

        var cached = await _cacheService.GetAsync<ScopeDto>(cacheKey);
        if (cached != null)
        {
            _logger.LogDebug("Cache hit for scope: {Key}", cacheKey);
            return cached;
        }

        var actionsToMatch = action == PermissionAction.Read
       ? new[]
         {
              PermissionAction.Read,
              PermissionAction.Create,
              PermissionAction.Update,
              PermissionAction.Delete,
              PermissionAction.Export,
              PermissionAction.Full,
         }
       : new[]
         {
              PermissionAction.Full,
              action,
         };

        var matchingPermissions = _scope.Permissions
            .Where(p => p.ResourceKey.Equals(resourceKey, StringComparison.OrdinalIgnoreCase) &&
                        actionsToMatch.Contains(p.Action))
            .ToList();

        var scope = CalculateScopeFromList(matchingPermissions);

        await _cacheService.SetAsync(cacheKey, scope, TimeSpan.FromMinutes(10));
        return scope;
    }

    // ═══════════════════════════════════════════════════════
    //  CalculateScopeFromList  (Deny wins + Party override)
    // ═══════════════════════════════════════════════════════

    private ScopeDto CalculateScopeFromList(List<PermissionDto> permissions)
    {
        if (permissions == null || !permissions.Any())
            return new ScopeDto { scope = ScopeType.None };

        // ─── ۱. Deny wins always ───
        if (permissions.Any(p => p.Effect == PermissionEffect.Deny))
            return new ScopeDto { scope = ScopeType.None };

        // ─── ۲. Party Allow overrides (با JoinEntity خودش) ───
        var personPerm = permissions.FirstOrDefault(p =>
            p.AssigneeType == AssigneeType.Party && p.Effect == PermissionEffect.allow);
        if (personPerm != null)
        {
            var personScope = personPerm.Scopes?.FirstOrDefault();
            if (personScope != null) return personScope;
            return new ScopeDto { scope = ScopeType.All };
        }

        // ─── ۳. Max scope از allowها ───
        var allowScopes = permissions
            .Where(p => p.Effect == PermissionEffect.allow)
            .Select(p => p.Scopes?.FirstOrDefault() ?? new ScopeDto { scope = ScopeType.All })
            .ToList();

        return allowScopes
            .OrderByDescending(s => (int)s.scope)
            .FirstOrDefault() ?? new ScopeDto { scope = ScopeType.None };
    }

    // ═══════════════════════════════════════════════════════
    //  IsEntityInScope
    // ═══════════════════════════════════════════════════════

    private bool IsEntityInScope(IOwnerableEntity entity, ScopeDto scope)
    {
        // Join support
        if (!string.IsNullOrEmpty(scope.JoinEntity))
        {
            var navProp = entity.GetType().GetProperty(scope.JoinEntity!);
            if (navProp == null) return false;

            var related = navProp.GetValue(entity);
            if (related is not IOwnerableEntity relatedOwner) return false;

            return IsOwnerInScope(relatedOwner, scope.scope);
        }

        return IsOwnerInScope(entity, scope.scope);
    }

    private bool IsOwnerInScope(IOwnerableEntity entity, ScopeType scope)
    {
        switch (scope)
        {
            case ScopeType.All:
                return true;

            case ScopeType.Account:
                return entity.OwnerUserId == _scope.UserId;

            case ScopeType.Self:
                // ─── FIX: مقایسه با PartyId نه UserId ───
                return _scope.PartyId.HasValue && entity.OwnerPersonId == _scope.PartyId.Value;

            case ScopeType.Unit:
                return _scope.OrganizationUnitIds?.Any(a => a == entity.OwnerOrganizationUnitId) ?? false;

            case ScopeType.UnitAndBelow:
                return _scope.OrganizationUnitIdsWithDescendants?.Any(a => a == entity.OwnerOrganizationUnitId) ?? false;

            case ScopeType.None:
            default:
                return false;
        }
    }

    // ═══════════════════════════════════════════════════════
    //  ApplyPermissionRule (allow + deny)
    // ═══════════════════════════════════════════════════════

    private async Task<List<PermissionRuleDto>> GetEffectiveRulesForResource(
        string resourceKey, PermissionEffect effect)
    {
        var allPermissions = _scope.Permissions;
        var relevantPermissions = allPermissions
            .Where(p => p.ResourceKey.Equals(resourceKey, StringComparison.OrdinalIgnoreCase) &&
                        p.Effect == effect &&
                        p.rules != null && p.rules.Any())
            .ToList();

        return relevantPermissions.SelectMany(p => p.rules).ToList();
    }

    private async Task<IQueryable<TEntity>> ApplyPermissionRule(IQueryable<TEntity> query)
    {
        var attribute = typeof(TEntity).GetCustomAttribute<SecuredResourceAttribute>();
        if (attribute == null) return query;

        string resourceKey = attribute.ResourceKey?.ToLower() ?? typeof(TEntity).Name.ToLower();
        var metadata = _metadataProvider.GetMetadata(resourceKey);
        if (metadata == null || !metadata.useDynamicFilter) return query;

        var allowRules = await GetEffectiveRulesForResource(resourceKey, PermissionEffect.allow);
        var denyRules = await GetEffectiveRulesForResource(resourceKey, PermissionEffect.Deny);

        // ─── Allow: OR within group, AND between groups ───
        if (allowRules.Any())
        {
            var allowExpr = BuildFilterExpression<TEntity>(allowRules, metadata);
            if (allowExpr != null) query = query.Where(allowExpr);
        }

        // ─── Deny: exclude matching rows ───
        if (denyRules.Any())
        {
            var denyExpr = BuildFilterExpression<TEntity>(denyRules, metadata);
            if (denyExpr != null)
            {
                var negated = NegateExpression(denyExpr);
                query = query.Where(negated);
            }
        }

        return query;
    }

    private static Expression<Func<TEntity, bool>> NegateExpression<TEntity>(
        Expression<Func<TEntity, bool>> expr)
    {
        var param = expr.Parameters[0];
        var body = Expression.Not(expr.Body);
        return Expression.Lambda<Func<TEntity, bool>>(body, param);
    }

    // ═══════════════════════════════════════════════════════
    //  Local rules evaluation (for CheckPermissionAsync)
    // ═══════════════════════════════════════════════════════

    private bool EvaluateLocalRules(TEntity entity, List<PermissionRuleDto> rules)
    {
        if (!rules.Any()) return true;
        // OR between groups, AND within same GroupOrder
        var groups = rules.GroupBy(r => r.GroupOrder ?? 0);
        foreach (var group in groups)
        {
            if (group.All(rule => EvaluateLocalRule(entity, rule)))
                return true;
        }
        return false;
    }

    private bool EvaluateLocalRule(TEntity entity, PermissionRuleDto rule)
    {
        if (!string.IsNullOrEmpty(rule.JoinEntity)) return false;
        if (string.IsNullOrEmpty(rule.FieldName)) return false;

        var prop = typeof(TEntity).GetProperty(rule.FieldName);
        if (prop == null) return false;

        var actual = prop.GetValue(entity);
        if (actual == null) return false;

        try
        {
            var targetType = actual.GetType();
            var expected = rule.Value == null ? null : Convert.ChangeType(rule.Value, targetType);

            return rule.Operator switch
            {
                ComparisonOperator.Equal => Equals(actual, expected),
                ComparisonOperator.NotEqual => !Equals(actual, expected),
                ComparisonOperator.GreateThan => Comparer<object>.Default.Compare(actual, expected) > 0,
                ComparisonOperator.LessThan => Comparer<object>.Default.Compare(actual, expected) < 0,
                _ => false
            };
        }
        catch
        {
            return false;
        }
    }

    // ═══════════════════════════════════════════════════════
    //  BuildFilterExpression (unchanged from before)
    // ═══════════════════════════════════════════════════════

    private Expression<Func<TEntity, bool>> BuildFilterExpression<TEntity>(
    List<PermissionRuleDto> rules, ResourceMetadataDto metadata)
    {
        if (!rules.Any()) return null!;

        var groups = rules.GroupBy(r => r.GroupOrder ?? 0).OrderBy(g => g.Key);
        Expression<Func<TEntity, bool>>? combined = null;

        foreach (var group in groups)
        {
            var ruleList = group.ToList();
            Expression<Func<TEntity, bool>>? groupExpr = null;
            bool firstEvaluated = false;

            foreach (var rule in ruleList)
            {
                var singleExpr = BuildSingleRuleExpression<TEntity>(rule, metadata);
                if (singleExpr == null) continue;

                if (!firstEvaluated)
                {
                    groupExpr = singleExpr;
                    firstEvaluated = true;
                }
                else
                {
                    var op = rule.LogicalOperator ?? LogicalOperator.OR;
                    groupExpr = CombineExpressions(
                        groupExpr!,
                        singleExpr,
                        op == LogicalOperator.OR ? Expression.OrElse : Expression.AndAlso);
                }
            }

            if (groupExpr == null) continue;
            if (combined == null)
                combined = groupExpr;
            else
                combined = CombineExpressions(combined, groupExpr, Expression.AndAlso);  // AND between groups
        }
        return combined!;
    }

    private Expression<Func<TEntity, bool>> BuildSingleRuleExpression<TEntity>(
        PermissionRuleDto rule, ResourceMetadataDto metadata)
    {
        var parameter = Expression.Parameter(typeof(TEntity), "e");
        Expression left;

        if (!string.IsNullOrEmpty(rule.JoinEntity))
        {
            var joinInfo = metadata.Joins.FirstOrDefault(j => j.NavigationName == rule.JoinEntity);
            if (joinInfo == null) return null!;

            var navProp = typeof(TEntity).GetProperty(rule.JoinEntity);
            if (navProp == null) return null!;
            var navigation = Expression.Property(parameter, navProp);

            bool isCollection = IsCollectionType(navProp.PropertyType);
            Type targetType;

            if (isCollection)
            {
                targetType = navProp.PropertyType.GetGenericArguments().First();
                var targetParam = Expression.Parameter(targetType, "t");
                var targetField = Expression.Property(targetParam, rule.FieldName);
                var right = ConvertValueToType(rule.Value, targetField.Type);
                var comparison = BuildComparison(targetField, right, rule.Operator);
                if (comparison == null) return null!;
                var anyLambda = Expression.Lambda(comparison, targetParam);
                var anyCall = Expression.Call(typeof(Enumerable), "Any", new[] { targetType }, navigation, anyLambda);
                left = anyCall;
            }
            else
            {
                var targetField = Expression.Property(navigation, rule.FieldName);
                var right = ConvertValueToType(rule.Value, targetField.Type);
                left = BuildComparison(targetField, right, rule.Operator);
                if (left == null) return null!;
            }

            return Expression.Lambda<Func<TEntity, bool>>(left, parameter);
        }
        else
        {
            var property = typeof(TEntity).GetProperty(rule.FieldName);
            if (property == null) return null!;
            left = Expression.Property(parameter, property);
            var right = ConvertValueToType(rule.Value, left.Type);
            left = BuildComparison(left, right, rule.Operator);
            if (left == null) return null!;
            return Expression.Lambda<Func<TEntity, bool>>(left, parameter);
        }
    }

    private bool IsCollectionType(Type type)
    {
        if (type == typeof(string)) return false;
        return typeof(IEnumerable).IsAssignableFrom(type) && type.IsGenericType;
    }

    private Expression BuildComparison(Expression left, Expression right, ComparisonOperator op)
    {
        switch (op)
        {
            case ComparisonOperator.Equal: return Expression.Equal(left, right);
            case ComparisonOperator.NotEqual: return Expression.NotEqual(left, right);
            case ComparisonOperator.GreateThan: return Expression.GreaterThan(left, right);
            case ComparisonOperator.LessThan: return Expression.LessThan(left, right);
            default: return null!;
        }
    }

    private Expression ConvertValueToType(object value, Type targetType)
    {
        if (value == null)
            return Expression.Constant(null, targetType);
        var converted = Convert.ChangeType(value, targetType);
        return Expression.Constant(converted, targetType);
    }

    private Expression<Func<T, bool>> CombineExpressions<T>(
        Expression<Func<T, bool>> left,
        Expression<Func<T, bool>> right,
        Func<Expression, Expression, BinaryExpression> combiner)
    {
        var param = Expression.Parameter(typeof(T));
        var leftVisitor = new ReplaceVisitor(left.Parameters[0], param);
        var rightVisitor = new ReplaceVisitor(right.Parameters[0], param);
        var combined = combiner(leftVisitor.Visit(left.Body), rightVisitor.Visit(right.Body));
        return Expression.Lambda<Func<T, bool>>(combined, param);
    }

    private class ReplaceVisitor : ExpressionVisitor
    {
        private readonly ParameterExpression _old;
        private readonly ParameterExpression _new;
        public ReplaceVisitor(ParameterExpression oldParam, ParameterExpression newParam)
        { _old = oldParam; _new = newParam; }
        protected override Expression VisitParameter(ParameterExpression node)
            => node == _old ? _new : base.VisitParameter(node);
    }
}