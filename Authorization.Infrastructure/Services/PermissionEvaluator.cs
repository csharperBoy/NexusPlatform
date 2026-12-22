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

namespace Authorization.Infrastructure.Services
{
    public class PermissionEvaluator : IPermissionEvaluator
    {
        public ActionEvaluation Evaluate(
            UserDataContext context,
            string resourceKey,
            PermissionAction action,
            IReadOnlyDictionary<string, object?> contextValues)
        {
            var matchingPermissions = context.Permissions
                .Where(p => p.ResourceKey.Equals(resourceKey, StringComparison.OrdinalIgnoreCase)
                         && (p.Action == PermissionAction.Full || p.Action == action))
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
                    AssigneeType = p.AssigneeType,
                    AssigneeId = p.AssigneeId,
                    Action = p.Action,
                    Effect = p.Effect,
                    Mode = DetermineMode(p.rules),
                    RulesMatch = rulesMatch,
                    ScopeMatch = scopeMatch,
                    IsEffective = isEffective,
                    FailureReason = !isEffective ? "خارج از بازه‌ی اعتبار"
                                 : !scopeMatch ? "خارج از محدوده‌ی Scope"
                                 : !rulesMatch ? "شرط‌ها مطابقت ندارند"
                                 : null,
                };

                applied.Add(ap);

                // Does this permission apply to this entity?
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

            // Deny wins
            if (denyMatches.Count > 0)
            {
                return new ActionEvaluation(
                    action, "Deny", false,
                    Array.Empty<string>(), applied);
            }

            // Unconditional allow
            if (allowUnconditional.Count > 0)
            {
                return new ActionEvaluation(
                    action, "Allow", true,
                    Array.Empty<string>(), applied);
            }

            // Conditional allow
            if (allowConditional.Count > 0)
            {
                var allConditions = allowConditional
                    .SelectMany(x => x.conds)
                    .Distinct()
                    .ToList();
                return new ActionEvaluation(
                    action, "Conditional", false,
                    allConditions, applied);
            }

            return new ActionEvaluation(
                action, "NoPermission", false,
                Array.Empty<string>(), applied);
        }

        // ═══════════════ Helpers ═══════════════

        private static bool IsEffective(PermissionDto p)
        {
            // PermissionDto needs IsActive, EffectiveFrom, ExpiresAt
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
            if (p.Scopes == null || p.Scopes.Count == 0)
                return true; // no scope → applies to all

            // همه‌ی scopes باید match کنند (AND). هر scope مجاز → OK.
            // از منظر امنیتی: سخت‌گیرانه‌تر = require all.
            // ولی scopeها معمولاً یکی‌اند. از اولی استفاده می‌کنیم.
            var scope = p.Scopes[0];

            if (scope.scope == ScopeType.All) return true;
            if (scope.scope == ScopeType.None) return false;

            // ─── Join support ───
            string ownerPrefix = !string.IsNullOrEmpty(scope.JoinEntity)
                ? scope.JoinEntity + "."
                : "";

            // ─── IndicatorValue بدون join = misconfigured ───
            // (چون IndicatorValue فیلد owner ندارد)
            if (string.IsNullOrEmpty(scope.JoinEntity))
            {
                // check if any owner key exists in context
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
            PermissionDto p,
            IReadOnlyDictionary<string, object?> values)
        {
            if (p.rules == null || p.rules.Count == 0)
                return (true, new List<string>());

            var contextRules = new List<PermissionRuleDto>();
            var valueLevelRules = new List<PermissionRuleDto>();

            foreach (var r in p.rules)
            {
                if (string.IsNullOrEmpty(r.FieldName)) continue;

                var effectiveKey = !string.IsNullOrEmpty(r.JoinEntity)
                    ? $"{r.JoinEntity}.{r.FieldName}"
                    : r.FieldName!;

                if (values.ContainsKey(effectiveKey))
                    contextRules.Add(r);
                else
                    valueLevelRules.Add(r);
            }

            // ─── context-level rules: AND ───
            if (contextRules.Count > 0)
            {
                foreach (var r in contextRules)
                {
                    var key = !string.IsNullOrEmpty(r.JoinEntity)
                        ? $"{r.JoinEntity}.{r.FieldName}"
                        : r.FieldName!;
                    if (!MatchRule(values[key], r.Value, r.Operator))
                        return (false, new List<string>());
                }
            }

            // ─── value-level rules: conditional ───
            var conditions = new List<string>();
            foreach (var r in valueLevelRules)
            {
                var prefix = !string.IsNullOrEmpty(r.JoinEntity) ? $"{r.JoinEntity}." : "";
                conditions.Add($"{prefix}{r.FieldName} {OperatorLabel(r.Operator)} {r.Value}");
            }

            return (true, conditions);
        }

        private static bool MatchRule(object? actual, string? expected, ComparisonOperator op)
        {
            if (actual == null && expected == null) return true;
            if (actual == null || expected == null) return false;

            // Enum comparison: actual = enum value (int), expected = string of int
            string actualStr = actual is Enum e
                ? Convert.ToInt32(e).ToString()
                : actual.ToString() ?? "";

            switch (op)
            {
                case ComparisonOperator.Equal:
                    return string.Equals(actualStr, expected, StringComparison.OrdinalIgnoreCase);

                case ComparisonOperator.NotEqual:
                    return !string.Equals(actualStr, expected, StringComparison.OrdinalIgnoreCase);

                case ComparisonOperator.GreateThan:
                    if (TryCompareNumbers(actualStr, expected, out var cmpGt)) return cmpGt > 0;
                    return string.CompareOrdinal(actualStr, expected) > 0;

                case ComparisonOperator.LessThan:
                    if (TryCompareNumbers(actualStr, expected, out var cmpLt)) return cmpLt < 0;
                    return string.CompareOrdinal(actualStr, expected) < 0;

                default: return false;
            }
        }

        private static bool TryCompareNumbers(string a, string b, out int cmp)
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
            if (rules.Count > 1) return "Custom";

            var rule = rules[0];
            if (rule.Operator != ComparisonOperator.Equal) return "Custom";

            if (string.IsNullOrEmpty(rule.JoinEntity) && rule.FieldName == "FkIndicatorId")
                return "Direct";

            if (rule.JoinEntity == "Indicator")
                return "ConditionalIndicator";

            if (string.IsNullOrEmpty(rule.JoinEntity))
                return "Conditional";

            return "Custom";
        }
    }
}