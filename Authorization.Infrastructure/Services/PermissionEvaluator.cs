using Core.Application.Abstractions.Authorization.PublicService;
using Core.Application.Context;
using Core.Shared.DTOs.Authorization;
using Core.Shared.Enums;
using Core.Shared.Enums.Authorization;

namespace Authorization.Infrastructure.Services;

public class PermissionEvaluator : IPermissionEvaluator
{
    private static readonly PermissionAction[] ReadImplicitActions = new[]
    {
        PermissionAction.Read,
        PermissionAction.Create,
        PermissionAction.Update,
        PermissionAction.Delete,
        PermissionAction.Export,
        PermissionAction.Full,
    };

    // Priority: strongest → weakest
    private static readonly AssigneeType[] LevelPriority = new[]
    {
        AssigneeType.User,
        AssigneeType.Party,
        AssigneeType.Post,
        AssigneeType.Role,
    };

    // ═══════════════ Public API ═══════════════

    public ActionEvaluation Evaluate(
        UserDataContext context,
        string resourceKey,
        PermissionAction action,
        IReadOnlyDictionary<string, object?> contextValues)
    {
        var decision = ResolveActionByPriority(context, resourceKey, action, contextValues);

        // ─── Read Deny blocks Update / Delete / Export (but NOT Create) ───
        if (action != PermissionAction.Read && action != PermissionAction.Create)
        {
            var readDecision = ResolveActionByPriority(
                context, resourceKey, PermissionAction.Read, contextValues);

            if (readDecision.Decision == "Deny")
            {
                return new ActionEvaluation(
                    action,
                    "Deny",
                    false,
                    new List<string> { "خواندن این رکورد ممنوع است" },
                    decision.AppliedPermissions);
            }
        }

        return decision;
    }

    // ═══════════════ Priority Resolution ═══════════════

    private ActionEvaluation ResolveActionByPriority(
        UserDataContext context,
        string resourceKey,
        PermissionAction action,
        IReadOnlyDictionary<string, object?> contextValues)
    {
        var actionsToMatch = action == PermissionAction.Read
            ? ReadImplicitActions
            : new[] { PermissionAction.Full, action };

        var matching = context.Permissions
            .Where(p => p.ResourceKey.Equals(resourceKey, StringComparison.OrdinalIgnoreCase)
                     && actionsToMatch.Contains(p.Action))
            .ToList();

        if (matching.Count == 0)
            return new ActionEvaluation(
                action, "NoPermission", false,
                Array.Empty<string>(), Array.Empty<AppliedPermission>());

        // Evaluate all permissions (for display)
        var applied = matching
            .Select(p => BuildApplied(p, context, contextValues))
            .ToList();

        // Group by level
        var byLevel = applied
            .GroupBy(ap => ap.AssigneeType)
            .ToDictionary(g => g.Key, g => g.ToList());

        // Priority: highest level with an applicable permission decides
        foreach (var level in LevelPriority)
        {
            if (!byLevel.TryGetValue(level, out var levelApplied)) continue;

            var applicable = levelApplied
                .Where(ap => ap.RulesMatch && ap.ScopeMatch && ap.IsEffective)
                .ToList();

            if (applicable.Count == 0) continue;  // no perm at this level applies → lower level

            // Within-level: Deny wins
            var denies = applicable.Where(ap => ap.Effect == PermissionEffect.Deny).ToList();
            if (denies.Count > 0)
                return new ActionEvaluation(action, "Deny", false, Array.Empty<string>(), applied);

            // Allow
            var allows = applicable.Where(ap => ap.Effect == PermissionEffect.allow).ToList();
            if (allows.Count == 0) continue;  // shouldn't happen

            // Unconditional vs conditional
            var unconditional = allows.Where(ap => ap.Conditions.Count == 0).ToList();
            if (unconditional.Count > 0)
                return new ActionEvaluation(action, "Allow", true, Array.Empty<string>(), applied);

            var allConditions = allows
                .SelectMany(ap => ap.Conditions)
                .Distinct()
                .ToList();
            return new ActionEvaluation(action, "Conditional", false, allConditions, applied);
        }

        return new ActionEvaluation(action, "NoPermission", false, Array.Empty<string>(), applied);
    }

    private AppliedPermission BuildApplied(
        PermissionDto p,
        UserDataContext context,
        IReadOnlyDictionary<string, object?> contextValues)
    {
        var isEffective = IsEffective(p);
        var scopeMatch = EvaluateScope(p, context, contextValues);
        var (rulesMatch, conditions) = EvaluateRules(p, contextValues);

        return new AppliedPermission
        {
            PermissionId = p.Id,
            Code = p.Code,
            AssigneeType = p.AssigneeType,
            AssigneeId = p.AssigneeId,
            EntityId = null,
            Action = p.Action,
            Effect = p.Effect,
            Mode = DetermineMode(p.rules),
            IndicatorIds = ExtractIndicatorIds(p.rules),
            ValueTypes = ExtractValueTypes(p.rules),
            ConditionField = ExtractConditionField(p.rules),
            ConditionJoin = ExtractConditionJoin(p.rules),
            ConditionValue = ExtractConditionValue(p.rules),
            RulesMatch = rulesMatch,
            ScopeMatch = scopeMatch,
            IsEffective = isEffective,
            FailureReason = !isEffective ? "خارج از بازه‌ی اعتبار"
                         : !scopeMatch ? "خارج از محدوده‌ی Scope"
                         : !rulesMatch ? "شرط‌ها مطابقت ندارند"
                         : null,
            Conditions = conditions.ToList(),
        };
    }

    // ═══════════════ Helpers (same as before) ═══════════════

    private static bool IsEffective(PermissionDto p)
    {
        var now = DateTime.UtcNow;
        if (p.IsActive == false) return false;
        if (p.EffectiveFrom.HasValue && p.EffectiveFrom.Value > now) return false;
        if (p.ExpiresAt.HasValue && p.ExpiresAt.Value < now) return false;
        return true;
    }

    private static bool EvaluateScope(
        PermissionDto p, UserDataContext ctx, IReadOnlyDictionary<string, object?> values)
    {
        if (p.Scopes == null || p.Scopes.Count == 0) return true;
        var scope = p.Scopes[0];
        if (scope.scope == ScopeType.All) return true;
        if (scope.scope == ScopeType.None) return false;

        string ownerPrefix = !string.IsNullOrEmpty(scope.JoinEntity) ? scope.JoinEntity + "." : "";

        if (string.IsNullOrEmpty(scope.JoinEntity))
        {
            var hasOwnerKey = values.Keys.Any(k =>
                k.EndsWith("OwnerOrganizationUnitId", StringComparison.OrdinalIgnoreCase)
                || k.EndsWith("OwnerPersonId", StringComparison.OrdinalIgnoreCase)
                || k.EndsWith("OwnerUserId", StringComparison.OrdinalIgnoreCase));
            if (!hasOwnerKey) return false;
        }

        return scope.scope switch
        {
            ScopeType.Self => GetGuid(values, $"{ownerPrefix}OwnerPersonId") is Guid pid
                && ctx.PartyId.HasValue && ctx.PartyId.Value == pid,
            ScopeType.Unit => GetGuid(values, $"{ownerPrefix}OwnerOrganizationUnitId") is Guid uid
                && ctx.OrganizationUnitIds != null
                && ctx.OrganizationUnitIds.Any(x => x == uid),
            ScopeType.UnitAndBelow => GetGuid(values, $"{ownerPrefix}OwnerOrganizationUnitId") is Guid uid
                && ctx.OrganizationUnitIdsWithDescendants != null
                && ctx.OrganizationUnitIdsWithDescendants.Any(x => x == uid),
            ScopeType.Account => GetGuid(values, $"{ownerPrefix}OwnerUserId") is Guid oid
                && oid == ctx.UserId,
            _ => false,
        };
    }

    private static Guid? GetGuid(IReadOnlyDictionary<string, object?> values, string key)
    {
        if (!values.TryGetValue(key, out var v)) return null;
        if (v is Guid g) return g;
        if (v is string s && Guid.TryParse(s, out var gs)) return gs;
        return null;
    }

    private static (bool match, List<string> conditions) EvaluateRules(
        PermissionDto p, IReadOnlyDictionary<string, object?> values)
    {
        if (p.rules == null || p.rules.Count == 0)
            return (true, new List<string>());

        var contextRules = new List<PermissionRuleDto>();
        var valueLevelGroups = new Dictionary<(string? join, string? field), List<PermissionRuleDto>>();

        foreach (var r in p.rules)
        {
            if (string.IsNullOrEmpty(r.FieldName)) continue;
            var effectiveKey = !string.IsNullOrEmpty(r.JoinEntity)
                ? $"{r.JoinEntity}.{r.FieldName}"
                : r.FieldName!;

            if (values.ContainsKey(effectiveKey)) contextRules.Add(r);
            else
            {
                var gk = (r.JoinEntity, r.FieldName);
                if (!valueLevelGroups.ContainsKey(gk))
                    valueLevelGroups[gk] = new List<PermissionRuleDto>();
                valueLevelGroups[gk].Add(r);
            }
        }

        // Context rules: within group (LogicalOperator), AND between groups
        if (contextRules.Count > 0)
        {
            var groups = contextRules.GroupBy(r => r.GroupOrder ?? 0).OrderBy(g => g.Key);
            foreach (var group in groups)
            {
                bool groupMatch = true;
                bool first = true;
                foreach (var r in group)
                {
                    var key = !string.IsNullOrEmpty(r.JoinEntity)
                        ? $"{r.JoinEntity}.{r.FieldName}"
                        : r.FieldName!;
                    var m = MatchRule(values[key], r.Value, r.Operator);
                    if (first) { groupMatch = m; first = false; }
                    else
                    {
                        var op = r.LogicalOperator ?? LogicalOperator.OR;
                        groupMatch = op == LogicalOperator.OR ? (groupMatch || m) : (groupMatch && m);
                    }
                }
                if (!groupMatch) return (false, new List<string>());
            }
        }

        // Value-level → conditions
        var conditions = new List<string>();
        foreach (var ((join, field), group) in valueLevelGroups)
        {
            var prefix = !string.IsNullOrEmpty(join) ? $"{join}." : "";
            if (group.Count == 1)
            {
                var r = group[0];
                conditions.Add($"{prefix}{field} {OperatorLabel(r.Operator)} {r.Value}");
            }
            else
            {
                var vals = group.Select(r => r.Value).Where(v => v != null).Distinct().ToArray();
                conditions.Add($"{prefix}{field} in [{string.Join(", ", vals)}]");
            }
        }

        return (true, conditions);
    }

    private static bool MatchRule(object? actual, string? expected, ComparisonOperator op)
    {
        if (actual == null && expected == null) return true;
        if (actual == null || expected == null) return false;
        string a = actual is Enum e ? Convert.ToInt32(e).ToString() : actual.ToString() ?? "";
        return op switch
        {
            ComparisonOperator.Equal => string.Equals(a, expected, StringComparison.OrdinalIgnoreCase),
            ComparisonOperator.NotEqual => !string.Equals(a, expected, StringComparison.OrdinalIgnoreCase),
            ComparisonOperator.GreateThan => TryCompare(a, expected, out var c1) ? c1 > 0 : string.CompareOrdinal(a, expected) > 0,
            ComparisonOperator.LessThan => TryCompare(a, expected, out var c2) ? c2 < 0 : string.CompareOrdinal(a, expected) < 0,
            _ => false,
        };
    }

    private static bool TryCompare(string a, string b, out int cmp)
    {
        cmp = 0;
        if (decimal.TryParse(a, out var da) && decimal.TryParse(b, out var db))
        {
            cmp = da.CompareTo(db);
            return true;
        }
        return false;
    }

    private static string OperatorLabel(ComparisonOperator op) => op switch
    {
        ComparisonOperator.Equal => "=",
        ComparisonOperator.NotEqual => "≠",
        ComparisonOperator.GreateThan => ">",
        ComparisonOperator.LessThan => "<",
        _ => "?",
    };

    private static string DetermineMode(List<PermissionRuleDto>? rules)
    {
        if (rules == null || rules.Count == 0) return "Custom";
        if (rules.Any(r => string.IsNullOrEmpty(r.JoinEntity) && r.FieldName == "FkIndicatorId"))
            return "Direct";
        if (rules.Any(r => r.JoinEntity == "Indicator"))
            return "ConditionalIndicator";
        if (rules.Count == 1 && string.IsNullOrEmpty(rules[0].JoinEntity))
            return "Conditional";
        return "Custom";
    }

    private static List<Guid>? ExtractIndicatorIds(List<PermissionRuleDto>? rules)
    {
        if (rules == null) return null;
        var ids = rules.Where(r => string.IsNullOrEmpty(r.JoinEntity) && r.FieldName == "FkIndicatorId")
            .Where(r => Guid.TryParse(r.Value, out _)).Select(r => Guid.Parse(r.Value!)).ToList();
        return ids.Count > 0 ? ids : null;
    }

    private static List<int>? ExtractValueTypes(List<PermissionRuleDto>? rules)
    {
        if (rules == null) return null;
        var types = rules.Where(r => string.IsNullOrEmpty(r.JoinEntity) && r.FieldName == "Type")
            .Where(r => int.TryParse(r.Value, out _)).Select(r => int.Parse(r.Value!)).ToList();
        return types.Count > 0 ? types : null;
    }

    private static string? ExtractConditionField(List<PermissionRuleDto>? rules)
    {
        if (rules == null || rules.Count != 1) return null;
        var r = rules[0];
        if (string.IsNullOrEmpty(r.JoinEntity) && r.FieldName == "FkIndicatorId") return null;
        if (r.FieldName == "Type" && string.IsNullOrEmpty(r.JoinEntity)) return null;  // valueType — not a "condition"
        return r.FieldName;
    }

    private static string? ExtractConditionJoin(List<PermissionRuleDto>? rules)
    {
        if (rules == null || rules.Count != 1) return null;
        return rules[0].JoinEntity;
    }

    private static string? ExtractConditionValue(List<PermissionRuleDto>? rules)
    {
        if (rules == null || rules.Count != 1) return null;
        var r = rules[0];
        if (string.IsNullOrEmpty(r.JoinEntity) && r.FieldName == "FkIndicatorId") return null;
        if (r.FieldName == "Type" && string.IsNullOrEmpty(r.JoinEntity)) return null;
        return r.Value;
    }
}