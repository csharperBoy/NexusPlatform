using Authorization.Application.DTOs.Permissions;
using Authorization.Application.Interfaces;
using Authorization.Domain.Entities;

using Authorization.Domain.Specifications;
using Core.Application.Abstractions;
using Core.Application.Abstractions.Authorization.PublicService;
using Core.Application.Abstractions.Caching;
using Core.Application.Abstractions.HR;
using Core.Application.Abstractions.Identity;
using Core.Application.Context;
using Core.Domain.Enums;
using Core.Shared.DTOs.Authorization;
using Core.Shared.Enums;


//using Core.Shared.DTOs.Identity;
using Core.Shared.Enums.Authorization;
using Microsoft.Extensions.Logging;

namespace Authorization.Infrastructure.Services;

public class PermissionEvaluator : IPermissionEvaluator
{
    public ActionEvaluation Evaluate(
    UserDataContext context,
    string resourceKey,
    PermissionAction action,
    IReadOnlyDictionary<string, object?> contextValues)
    {
        // ─── Implicit Read: هر permissionی که Read را ضمنی می‌دهد ───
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

        var matchingPermissions = context.Permissions
            .Where(p => p.ResourceKey.Equals(resourceKey, StringComparison.OrdinalIgnoreCase)
                     && actionsToMatch.Contains(p.Action))
            .ToList();

        if (matchingPermissions.Count == 0)
        {
            return new ActionEvaluation(
                action, "NoPermission", false,
                Array.Empty<string>(), Array.Empty<AppliedPermission>());
        }

        var applied = new List<AppliedPermission>();
        var denyMatches = new List<AppliedPermission>();
        var allowUnconditional = new List<AppliedPermission>();
        var allowConditional = new List<(AppliedPermission perm, List<string> conds)>();

        foreach (var p in matchingPermissions)
        {
            var isEffective = IsEffective(p);
            var scopeMatch = EvaluateScope(p, context, contextValues);
            var (rulesMatch, conditions) = EvaluateRules(p, contextValues);

            var ap = new AppliedPermission
            {
                PermissionId = p.Id,
                Code = p.Code,   // ← NEW

                AssigneeType = p.AssigneeType,
                AssigneeId = p.AssigneeId,
                EntityId = null,
                Action = p.Action,
                Effect = p.Effect,
                Mode = DetermineMode(p.rules),

                // ─── NEW: display config ───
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
            };

            applied.Add(ap);

            if (!isEffective) continue;
            if (!scopeMatch) continue;
            if (!rulesMatch) continue;

            if (p.Effect == PermissionEffect.Deny)
                denyMatches.Add(ap);
            else if (conditions.Count == 0)
                allowUnconditional.Add(ap);
            else
                allowConditional.Add((ap, conditions));
        }

        if (denyMatches.Count > 0)
            return new ActionEvaluation(action, "Deny", false, Array.Empty<string>(), applied);

        if (allowUnconditional.Count > 0)
            return new ActionEvaluation(action, "Allow", true, Array.Empty<string>(), applied);

        if (allowConditional.Count > 0)
        {
            var allConditions = allowConditional.SelectMany(x => x.conds).Distinct().ToList();
            return new ActionEvaluation(action, "Conditional", false, allConditions, applied);
        }

        return new ActionEvaluation(action, "NoPermission", false, Array.Empty<string>(), applied);
    }

    // ═══════════════ Helpers ═══════════════
    private static List<Guid>? ExtractIndicatorIds(List<PermissionRuleDto>? rules)
    {
        if (rules == null) return null;
        var ids = rules
            .Where(r => string.IsNullOrEmpty(r.JoinEntity) && r.FieldName == "FkIndicatorId")
            .Where(r => Guid.TryParse(r.Value, out _))
            .Select(r => Guid.Parse(r.Value!))
            .ToList();
        return ids.Count > 0 ? ids : null;
    }

    private static List<int>? ExtractValueTypes(List<PermissionRuleDto>? rules)
    {
        if (rules == null) return null;
        var types = rules
            .Where(r => string.IsNullOrEmpty(r.JoinEntity) && r.FieldName == "Type")
            .Where(r => int.TryParse(r.Value, out _))
            .Select(r => int.Parse(r.Value!))
            .ToList();
        return types.Count > 0 ? types : null;
    }

    private static string? ExtractConditionField(List<PermissionRuleDto>? rules)
    {
        if (rules == null || rules.Count != 1) return null;
        var r = rules[0];
        if (string.IsNullOrEmpty(r.JoinEntity) && r.FieldName == "FkIndicatorId") return null;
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
        return r.Value;
    }
    private static bool IsEffective(PermissionDto p)
    {
        var now = DateTime.UtcNow;
        if (p.IsActive == false) return false;
        if (p.EffectiveFrom.HasValue && p.EffectiveFrom.Value > now) return false;
        if (p.ExpiresAt.HasValue && p.ExpiresAt.Value < now) return false;
        return true;
    }

    private static bool EvaluateScope(
        PermissionDto p,
        UserDataContext ctx,
        IReadOnlyDictionary<string, object?> values)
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

    /// <summary>
    /// ارزیابی rules:
    /// - context rules (کلید در contextValues موجود): گروه‌بندی بر اساس GroupOrder → OR within, AND between
    /// - value-level rules (کلید در context نیست): گروه‌بندی بر اساس (JoinEntity, FieldName) → به condition تبدیل
    /// </summary>
    private static (bool match, List<string> conditions) EvaluateRules(
    PermissionDto p,
    IReadOnlyDictionary<string, object?> values)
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

            if (values.ContainsKey(effectiveKey))
                contextRules.Add(r);
            else
            {
                var gk = (r.JoinEntity, r.FieldName);
                if (!valueLevelGroups.ContainsKey(gk))
                    valueLevelGroups[gk] = new List<PermissionRuleDto>();
                valueLevelGroups[gk].Add(r);
            }
        }

        // ─── Context rules: within group using LogicalOperator, AND between groups ───
        if (contextRules.Count > 0)
        {
            var groups = contextRules.GroupBy(r => r.GroupOrder ?? 0).OrderBy(g => g.Key);
            foreach (var group in groups)
            {
                var ruleList = group.ToList();
                bool groupMatch = true;
                bool firstEvaluated = false;

                foreach (var r in ruleList)
                {
                    var key = !string.IsNullOrEmpty(r.JoinEntity)
                        ? $"{r.JoinEntity}.{r.FieldName}"
                        : r.FieldName!;
                    var ruleMatch = MatchRule(values[key], r.Value, r.Operator);

                    if (!firstEvaluated)
                    {
                        groupMatch = ruleMatch;
                        firstEvaluated = true;
                    }
                    else
                    {
                        var op = r.LogicalOperator ?? LogicalOperator.OR;
                        if (op == LogicalOperator.OR)
                            groupMatch = groupMatch || ruleMatch;
                        else
                            groupMatch = groupMatch && ruleMatch;
                    }
                }

                if (!groupMatch) return (false, new List<string>());
            }
        }

        // ─── Value-level rules → conditions ───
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

        string actualStr = actual is Enum e
            ? Convert.ToInt32(e).ToString()
            : actual.ToString() ?? "";

        return op switch
        {
            ComparisonOperator.Equal => string.Equals(actualStr, expected, StringComparison.OrdinalIgnoreCase),
            ComparisonOperator.NotEqual => !string.Equals(actualStr, expected, StringComparison.OrdinalIgnoreCase),
            ComparisonOperator.GreateThan => TryCompare(actualStr, expected, out var c) ? c > 0 : string.CompareOrdinal(actualStr, expected) > 0,
            ComparisonOperator.LessThan => TryCompare(actualStr, expected, out var c) ? c < 0 : string.CompareOrdinal(actualStr, expected) < 0,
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

    /// <summary>
    /// Direct در حضور FkIndicatorId rule (چندید تا)
    /// ConditionalIndicator در حضور JoinEntity="Indicator"
    /// Conditional یک rule بدون join (نه FkIndicatorId)
    /// </summary>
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
}
