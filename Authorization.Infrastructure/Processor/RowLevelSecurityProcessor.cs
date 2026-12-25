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

    // Priority: strongest → weakest
    private static readonly AssigneeType[] LevelPriority = new[]
    {
        AssigneeType.User,
        AssigneeType.Party,
        AssigneeType.Post,
        AssigneeType.Role,
    };

    // Implicit Read: هر permission این actionها → Read را هم می‌دهد
    private static readonly PermissionAction[] ReadImplicitActions = new[]
    {
        PermissionAction.Read,
        PermissionAction.Create,
        PermissionAction.Update,
        PermissionAction.Delete,
        PermissionAction.Export,
        PermissionAction.Full,
    };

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

        if ((scopedEntity.OwnerPersonId == null || scopedEntity.OwnerPersonId == Guid.Empty)
            && _scope.PartyId.HasValue && _scope.PartyId.Value != Guid.Empty)
            scopedEntity.SetPersonOwner(_scope.PartyId.Value);

        if ((scopedEntity.OwnerOrganizationUnitId == null || scopedEntity.OwnerOrganizationUnitId == Guid.Empty)
            && _scope.OrganizationUnitIds?.FirstOrDefault() is Guid unitId && unitId != Guid.Empty)
            scopedEntity.SetOrganizationUnitOwner(unitId);

        if ((scopedEntity.OwnerPositionId == null || scopedEntity.OwnerPositionId == Guid.Empty)
            && _scope.PostIds?.FirstOrDefault() is Guid postId && postId != Guid.Empty)
            scopedEntity.SetPositionOwner(postId);

        if ((scopedEntity.OwnerUserId == null || scopedEntity.OwnerUserId == Guid.Empty)
            && _scope.UserId != Guid.Empty)
            scopedEntity.SetUserOwner(_scope.UserId);

        await Task.CompletedTask;
    }

    // ═══════════════════════════════════════════════════════
    //  ApplyFilter — priority model
    // ═══════════════════════════════════════════════════════

    public async Task<IQueryable<TEntity>> ApplyFilter(IQueryable<TEntity> query)
    {
        if (!_lifetimeTracker.IsStarted) return query;

        // ─── از لوپ منطقی جلوگیری کن (Permission/Resource خودشان نیستند که فیلتر شوند) ───
        if (typeof(TEntity) == typeof(Permission) || typeof(TEntity) == typeof(Resource))
            return query;

        var attr = typeof(TEntity).GetCustomAttribute<SecuredResourceAttribute>();
        if (attr == null) return query;

        string resourceKey = attr.ResourceKey?.ToLower() ?? typeof(TEntity).Name.ToLower();
        var metadata = _metadataProvider.GetMetadata(resourceKey);
        if (metadata == null) return query;

        // Gate: اگر resource از scope یا dynamic filter پشتیبانی نمی‌کند، فیلتر اعمال نکن
        if (!metadata.useDynamicFilter && !metadata.useScope) return query;

        var filter = BuildPriorityFilter(resourceKey, PermissionAction.Read, metadata);
        if (filter == null)
            return query.Where(AlwaysFalse<TEntity>());

        return query.Where(filter);
    }

    private Expression<Func<TEntity, bool>>? BuildPriorityFilter(
        string resourceKey, PermissionAction action, ResourceMetadataDto metadata)
    {
        var actionsToMatch = action == PermissionAction.Read
            ? ReadImplicitActions
            : new[] { PermissionAction.Full, action };

        var matching = _scope.Permissions
            .Where(p => p.ResourceKey.Equals(resourceKey, StringComparison.OrdinalIgnoreCase)
                     && actionsToMatch.Contains(p.Action)
                     && IsPermissionEffective(p))
            .ToList();

        if (matching.Count == 0) return null;

        var byLevel = matching.GroupBy(p => p.AssigneeType).ToDictionary(g => g.Key, g => g.ToList());

        Expression<Func<TEntity, bool>>? userAllows = null, userDenies = null, userApplies = null;
        Expression<Func<TEntity, bool>>? partyAllows = null, partyDenies = null, partyApplies = null;
        Expression<Func<TEntity, bool>>? postAllows = null, postDenies = null, postApplies = null;
        Expression<Func<TEntity, bool>>? roleAllows = null, roleDenies = null, roleApplies = null;

        void FillLevel(
            AssigneeType level,
            ref Expression<Func<TEntity, bool>>? allows,
            ref Expression<Func<TEntity, bool>>? denies,
            ref Expression<Func<TEntity, bool>>? applies)
        {
            if (!byLevel.TryGetValue(level, out var perms)) return;

            foreach (var p in perms)
            {
                var expr = BuildPermissionExpression(p, metadata);
                if (expr == null) continue;

                if (p.Effect == PermissionEffect.Deny)
                    denies = denies == null ? expr : CombineExpressions(denies, expr, Expression.OrElse);
                else
                    allows = allows == null ? expr : CombineExpressions(allows, expr, Expression.OrElse);

                applies = applies == null ? expr : CombineExpressions(applies, expr, Expression.OrElse);
            }
        }

        FillLevel(AssigneeType.User, ref userAllows, ref userDenies, ref userApplies);
        FillLevel(AssigneeType.Party, ref partyAllows, ref partyDenies, ref partyApplies);
        FillLevel(AssigneeType.Post, ref postAllows, ref postDenies, ref postApplies);
        FillLevel(AssigneeType.Role, ref roleAllows, ref roleDenies, ref roleApplies);

        Expression<Func<TEntity, bool>>? final = null;

        void AddLevelTerm(
            Expression<Func<TEntity, bool>>? allows,
            Expression<Func<TEntity, bool>>? denies,
            IEnumerable<Expression<Func<TEntity, bool>>?> higherApplies)
        {
            if (allows == null) return;

            var term = denies != null
                ? CombineExpressions(allows, Negate(denies), Expression.AndAlso)
                : allows;

            foreach (var ha in higherApplies)
            {
                if (ha == null) continue;
                term = CombineExpressions(Negate(ha), term, Expression.AndAlso);
            }

            final = final == null ? term : CombineExpressions(final, term, Expression.OrElse);
        }

        AddLevelTerm(userAllows, userDenies, Array.Empty<Expression<Func<TEntity, bool>>?>());
        AddLevelTerm(partyAllows, partyDenies, new[] { userApplies });
        AddLevelTerm(postAllows, postDenies, new[] { userApplies, partyApplies });
        AddLevelTerm(roleAllows, roleDenies, new[] { userApplies, partyApplies, postApplies });

        return final;
    }

    private static bool IsPermissionEffective(PermissionDto p)
    {
        var now = DateTime.UtcNow;
        if (p.IsActive == false) return false;
        if (p.EffectiveFrom.HasValue && p.EffectiveFrom.Value > now) return false;
        if (p.ExpiresAt.HasValue && p.ExpiresAt.Value < now) return false;
        return true;
    }

    private Expression<Func<TEntity, bool>>? BuildPermissionExpression(
        PermissionDto p, ResourceMetadataDto metadata)
    {
        var hasRules = metadata.useDynamicFilter && p.rules?.Any() == true;
        var ruleExpr = hasRules ? BuildRuleExpression(p.rules!, metadata) : null;
        var scopeExpr = metadata.useScope ? BuildScopeExpression(p) : null;

        if (!hasRules && scopeExpr == null) return AlwaysTrue<TEntity>();
        if (!hasRules) return scopeExpr;
        if (scopeExpr == null) return ruleExpr;
        return CombineExpressions(ruleExpr!, scopeExpr, Expression.AndAlso);
    }

    private Expression<Func<TEntity, bool>> BuildRuleExpression(
        List<PermissionRuleDto> rules, ResourceMetadataDto metadata)
    {
        var groups = rules.GroupBy(r => r.GroupOrder ?? 0).OrderBy(g => g.Key);
        Expression<Func<TEntity, bool>>? combined = null;

        foreach (var group in groups)
        {
            Expression<Func<TEntity, bool>>? groupExpr = null;
            bool first = true;
            foreach (var r in group)
            {
                var single = BuildSingleRuleExpression(r, metadata) ?? AlwaysFalse<TEntity>();
                if (first) { groupExpr = single; first = false; }
                else
                {
                    var op = r.LogicalOperator ?? LogicalOperator.OR;
                    groupExpr = CombineExpressions(groupExpr!, single,
                        op == LogicalOperator.OR ? Expression.OrElse : Expression.AndAlso);
                }
            }
            if (groupExpr == null) continue;
            combined = combined == null
                ? groupExpr
                : CombineExpressions(combined, groupExpr, Expression.AndAlso);
        }

        return combined ?? AlwaysFalse<TEntity>();
    }

    private Expression<Func<TEntity, bool>>? BuildScopeExpression(PermissionDto p)
    {
        if (p.Scopes == null || p.Scopes.Count == 0) return null;
        var scope = p.Scopes[0];
        if (scope.scope == ScopeType.All) return null;
        if (scope.scope == ScopeType.None) return AlwaysFalse<TEntity>();

        var param = Expression.Parameter(typeof(TEntity), "e");
        Expression ownerExpr;

        if (!string.IsNullOrEmpty(scope.JoinEntity))
        {
            var navProp = typeof(TEntity).GetProperty(scope.JoinEntity!);
            if (navProp == null) return AlwaysFalse<TEntity>();
            ownerExpr = Expression.Property(param, navProp);
        }
        else
        {
            if (!typeof(IOwnerableEntity).IsAssignableFrom(typeof(TEntity)))
            {
                _logger.LogWarning(
                    "Resource has useScope=true but entity {Entity} is not IOwnerableEntity (no JoinEntity either). Scope skipped.",
                    typeof(TEntity).Name);
                return null;
            }
            ownerExpr = param;
        }

        Expression comparison;
        switch (scope.scope)
        {
            case ScopeType.Self:
                {
                    if (!_scope.PartyId.HasValue) return AlwaysFalse<TEntity>();
                    var prop = Expression.Property(ownerExpr, "OwnerPersonId");
                    comparison = Expression.Equal(prop, Expression.Constant(_scope.PartyId.Value, typeof(Guid?)));
                    break;
                }
            case ScopeType.Unit:
                {
                    var units = _scope.OrganizationUnitIds?.Where(u => u.HasValue).Select(u => u!.Value).ToList() ?? new();
                    if (units.Count == 0) return AlwaysFalse<TEntity>();
                    var prop = Expression.Property(ownerExpr, "OwnerOrganizationUnitId");
                    comparison = BuildGuidContainsExpression(prop, units);
                    break;
                }
            case ScopeType.UnitAndBelow:
                {
                    var units = _scope.OrganizationUnitIdsWithDescendants?.Where(u => u.HasValue).Select(u => u!.Value).ToList() ?? new();
                    if (units.Count == 0) return AlwaysFalse<TEntity>();
                    var prop = Expression.Property(ownerExpr, "OwnerOrganizationUnitId");
                    comparison = BuildGuidContainsExpression(prop, units);
                    break;
                }
            case ScopeType.Account:
                {
                    var prop = Expression.Property(ownerExpr, "OwnerUserId");
                    comparison = Expression.Equal(prop, Expression.Constant(_scope.UserId, typeof(Guid?)));
                    break;
                }
            default: return AlwaysFalse<TEntity>();
        }

        return Expression.Lambda<Func<TEntity, bool>>(comparison, param);
    }

    /// <summary>
    /// NULL-safe `units.Contains(prop)` — اگر prop null باشد، false.
    /// از `Enumerable.Contains` استفاده می‌کند روی `Guid?`.
    /// </summary>
    private static Expression BuildGuidContainsExpression(Expression propExpr, List<Guid> units)
    {
        // prop is Guid? — Enumerable.Contains<Guid?>(list, prop)
        // با list = units.Cast<Guid?>().ToList() که constant می‌شود
        var nullableUnits = units.Select(u => (Guid?)u).ToList();
        var listConst = Expression.Constant(nullableUnits);
        var contains = typeof(Enumerable).GetMethods()
            .First(m => m.Name == "Contains" && m.GetParameters().Length == 2)
            .MakeGenericMethod(typeof(Guid?));
        return Expression.Call(contains, listConst, propExpr);
    }

    private Expression<Func<TEntity, bool>>? BuildSingleRuleExpression(
        PermissionRuleDto rule, ResourceMetadataDto metadata)
    {
        var parameter = Expression.Parameter(typeof(TEntity), "e");
        Expression left;

        if (!string.IsNullOrEmpty(rule.JoinEntity))
        {
            var joinInfo = metadata.Joins.FirstOrDefault(j => j.NavigationName == rule.JoinEntity);
            if (joinInfo == null) return null;

            var navProp = typeof(TEntity).GetProperty(rule.JoinEntity);
            if (navProp == null) return null;
            var navigation = Expression.Property(parameter, navProp);

            bool isCollection = IsCollectionType(navProp.PropertyType);
            if (isCollection)
            {
                var targetType = navProp.PropertyType.GetGenericArguments().First();
                var targetParam = Expression.Parameter(targetType, "t");
                var targetField = Expression.Property(targetParam, rule.FieldName);
                var right = ConvertValueToType(rule.Value, targetField.Type);
                var comparison = BuildComparison(targetField, right, rule.Operator);
                if (comparison == null) return null;
                var anyLambda = Expression.Lambda(comparison, targetParam);
                left = Expression.Call(typeof(Enumerable), "Any", new[] { targetType }, navigation, anyLambda);
            }
            else
            {
                var targetField = Expression.Property(navigation, rule.FieldName);
                var right = ConvertValueToType(rule.Value, targetField.Type);
                left = BuildComparison(targetField, right, rule.Operator);
                if (left == null) return null;
            }
            return Expression.Lambda<Func<TEntity, bool>>(left, parameter);
        }
        else
        {
            var property = typeof(TEntity).GetProperty(rule.FieldName);
            if (property == null) return null;
            left = Expression.Property(parameter, property);
            var right = ConvertValueToType(rule.Value, left.Type);
            left = BuildComparison(left, right, rule.Operator);
            if (left == null) return null;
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
        return op switch
        {
            ComparisonOperator.Equal => Expression.Equal(left, right),
            ComparisonOperator.NotEqual => Expression.NotEqual(left, right),
            ComparisonOperator.GreateThan => Expression.GreaterThan(left, right),
            ComparisonOperator.LessThan => Expression.LessThan(left, right),
            _ => null!,
        };
    }

    private Expression ConvertValueToType(object value, Type targetType)
    {
        if (value == null)
            return Expression.Constant(null, targetType);
        var converted = Convert.ChangeType(value, targetType);
        return Expression.Constant(converted, targetType);
    }

    // ═══════════════════════════════════════════════════════
    //  CheckPermissionAsync — priority model on entity
    // ═══════════════════════════════════════════════════════

    public async Task CheckPermissionAsync(TEntity entity, PermissionAction action, DbContext? dbContext = null)
    {
        if (!_lifetimeTracker.IsStarted) return;
        if (typeof(TEntity) == typeof(Permission) || typeof(TEntity) == typeof(Resource)) return;

        var attr = typeof(TEntity).GetCustomAttribute<SecuredResourceAttribute>();
        if (attr == null) return;
        if (attr.ResourceKey == "audit.auditlog" && action == PermissionAction.Create) return;

        var userId = _scope.UserId;
        if (userId == Guid.Empty) return;

        string resourceKey = attr.ResourceKey?.ToLower() ?? typeof(TEntity).Name.ToLower();
        var metadata = _metadataProvider.GetMetadata(resourceKey);

        if (dbContext != null && metadata != null)
            await LoadNeededNavigations(entity, resourceKey, metadata, action, dbContext);

        var decision = ResolveOnEntity(entity, resourceKey, action, metadata);
        if (decision != "Allow" && decision != "Conditional")
            throw new UnauthorizedAccessException(
                $"User does not have {action} permission on resource {resourceKey}.");

        // Read Deny blocks Update / Delete / Export (but not Create)
        if (action != PermissionAction.Read && action != PermissionAction.Create)
        {
            var readDecision = ResolveOnEntity(entity, resourceKey, PermissionAction.Read, metadata);
            if (readDecision == "Deny")
                throw new UnauthorizedAccessException("خواندن این رکورد ممنوع است.");
        }
    }

    private string ResolveOnEntity(
        TEntity entity, string resourceKey, PermissionAction action, ResourceMetadataDto? metadata)
    {
        var actionsToMatch = action == PermissionAction.Read
            ? ReadImplicitActions
            : new[] { PermissionAction.Full, action };

        var matching = _scope.Permissions
            .Where(p => p.ResourceKey.Equals(resourceKey, StringComparison.OrdinalIgnoreCase)
                     && actionsToMatch.Contains(p.Action)
                     && IsPermissionEffective(p))
            .ToList();

        if (matching.Count == 0) return "NoPermission";

        var byLevel = matching.GroupBy(p => p.AssigneeType).ToDictionary(g => g.Key, g => g.ToList());

        var useScope = metadata?.useScope ?? false;
        var useDynamicFilter = metadata?.useDynamicFilter ?? false;

        foreach (var level in LevelPriority)
        {
            if (!byLevel.TryGetValue(level, out var levelPerms)) continue;

            var allows = 0;
            var denies = 0;

            foreach (var p in levelPerms)
            {
                if (useScope && !EvaluateScopeOnEntity(p, entity)) continue;
                if (useDynamicFilter && !EvaluateRulesOnEntity(p, entity)) continue;

                if (p.Effect == PermissionEffect.Deny) denies++;
                else allows++;
            }

            if (denies > 0) return "Deny";
            if (allows > 0) return "Allow";
        }

        return "NoPermission";
    }

    private bool EvaluateScopeOnEntity(PermissionDto p, TEntity entity)
    {
        if (p.Scopes == null || p.Scopes.Count == 0) return true;
        var scope = p.Scopes[0];
        if (scope.scope == ScopeType.All) return true;
        if (scope.scope == ScopeType.None) return false;

        IOwnerableEntity? owner;
        if (!string.IsNullOrEmpty(scope.JoinEntity))
        {
            var nav = typeof(TEntity).GetProperty(scope.JoinEntity!)?.GetValue(entity);
            owner = nav as IOwnerableEntity;
            if (owner == null) return false;   // join points to non-ownerable — deny
        }
        else
        {
            owner = entity as IOwnerableEntity;
            if (owner == null) return true;   // old behavior: skip scope if non-ownerable (fail-open)
        }

        return scope.scope switch
        {
            ScopeType.Self => _scope.PartyId.HasValue && owner.OwnerPersonId == _scope.PartyId.Value,
            ScopeType.Unit => _scope.OrganizationUnitIds?.Any(u => u == owner.OwnerOrganizationUnitId) ?? false,
            ScopeType.UnitAndBelow => _scope.OrganizationUnitIdsWithDescendants?.Any(u => u == owner.OwnerOrganizationUnitId) ?? false,
            ScopeType.Account => owner.OwnerUserId == _scope.UserId,
            _ => false,
        };
    }

    private bool EvaluateRulesOnEntity(PermissionDto p, TEntity entity)
    {
        if (p.rules == null || p.rules.Count == 0) return true;

        var groups = p.rules.GroupBy(r => r.GroupOrder ?? 0).OrderBy(g => g.Key);
        foreach (var group in groups)
        {
            var groupMatch = true;
            var first = true;
            foreach (var r in group)
            {
                var m = EvaluateRuleOnEntity(entity, r);
                if (first) { groupMatch = m; first = false; }
                else
                {
                    var op = r.LogicalOperator ?? LogicalOperator.OR;
                    groupMatch = op == LogicalOperator.OR ? (groupMatch || m) : (groupMatch && m);
                }
            }
            if (!groupMatch) return false;
        }
        return true;
    }

    private bool EvaluateRuleOnEntity(TEntity entity, PermissionRuleDto rule)
    {
        if (string.IsNullOrEmpty(rule.FieldName)) return false;

        object? actual;
        if (!string.IsNullOrEmpty(rule.JoinEntity))
        {
            var nav = typeof(TEntity).GetProperty(rule.JoinEntity!)?.GetValue(entity);
            if (nav == null) return false;
            actual = nav.GetType().GetProperty(rule.FieldName!)?.GetValue(nav);
        }
        else
        {
            actual = typeof(TEntity).GetProperty(rule.FieldName!)?.GetValue(entity);
        }

        return MatchRuleValue(actual, rule.Value, rule.Operator);
    }

    private static bool MatchRuleValue(object? actual, string? expected, ComparisonOperator op)
    {
        if (actual == null && expected == null) return true;
        if (actual == null || expected == null) return false;
        var a = actual is Enum e ? Convert.ToInt32(e).ToString() : actual.ToString() ?? "";
        return op switch
        {
            ComparisonOperator.Equal => string.Equals(a, expected, StringComparison.OrdinalIgnoreCase),
            ComparisonOperator.NotEqual => !string.Equals(a, expected, StringComparison.OrdinalIgnoreCase),
            ComparisonOperator.GreateThan => CompareNumericOrString(a, expected) > 0,
            ComparisonOperator.LessThan => CompareNumericOrString(a, expected) < 0,
            _ => false,
        };
    }

    private static int CompareNumericOrString(string a, string b)
    {
        if (decimal.TryParse(a, out var da) && decimal.TryParse(b, out var db))
            return da.CompareTo(db);
        return string.CompareOrdinal(a, b);
    }

    // ═══════════════════════════════════════════════════════
    //  LoadNeededNavigations
    // ═══════════════════════════════════════════════════════

    private async Task LoadNeededNavigations(
        TEntity entity, string resourceKey, ResourceMetadataDto metadata,
        PermissionAction action, DbContext dbContext)
    {
        var navs = new HashSet<string>();

        var actionsToMatch = action == PermissionAction.Read
            ? ReadImplicitActions
            : new[] { PermissionAction.Full, action };

        var matching = _scope.Permissions
            .Where(p => p.ResourceKey.Equals(resourceKey, StringComparison.OrdinalIgnoreCase)
                     && actionsToMatch.Contains(p.Action)
                     && IsPermissionEffective(p))
            .ToList();

        foreach (var p in matching)
        {
            if (metadata.useScope && p.Scopes != null && p.Scopes.Count > 0
                && !string.IsNullOrEmpty(p.Scopes[0].JoinEntity))
                navs.Add(p.Scopes[0].JoinEntity!);

            if (metadata.useDynamicFilter && p.rules != null)
            {
                foreach (var r in p.rules)
                {
                    if (!string.IsNullOrEmpty(r.JoinEntity))
                        navs.Add(r.JoinEntity!);
                }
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
            return;

        try
        {
            var related = await dbContext.FindAsync(targetType, new[] { fkValue });
            if (related != null)
                navProp.SetValue(entity, related);
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "Failed to load navigation {Nav} for {Entity}.",
                navName, typeof(TEntity).Name);
        }
    }

    // ═══════════════════════════════════════════════════════
    //  Expression Helpers
    // ═══════════════════════════════════════════════════════

    private static Expression<Func<T, bool>> AlwaysTrue<T>() => _ => true;
    private static Expression<Func<T, bool>> AlwaysFalse<T>() => _ => false;

    private static Expression<Func<T, bool>> Negate<T>(Expression<Func<T, bool>> expr)
    {
        var p = expr.Parameters[0];
        return Expression.Lambda<Func<T, bool>>(Expression.Not(expr.Body), p);
    }

    private Expression<Func<T, bool>> CombineExpressions<T>(
        Expression<Func<T, bool>> left,
        Expression<Func<T, bool>> right,
        Func<Expression, Expression, BinaryExpression> combiner)
    {
        var param = Expression.Parameter(typeof(T));
        var lv = new ReplaceVisitor(left.Parameters[0], param);
        var rv = new ReplaceVisitor(right.Parameters[0], param);
        var combined = combiner(lv.Visit(left.Body), rv.Visit(right.Body));
        return Expression.Lambda<Func<T, bool>>(combined, param);
    }

    private class ReplaceVisitor : ExpressionVisitor
    {
        private readonly ParameterExpression _old;
        private readonly ParameterExpression _new;

        public ReplaceVisitor(ParameterExpression oldParam, ParameterExpression newParam)
        {
            _old = oldParam;
            _new = newParam;
        }

        protected override Expression VisitParameter(ParameterExpression node)
            => node == _old ? _new : base.VisitParameter(node);
    }
}