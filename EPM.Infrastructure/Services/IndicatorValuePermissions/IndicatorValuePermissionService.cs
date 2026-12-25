using Core.Application.Abstractions.Authorization.PublicService;
using Core.Shared.DTOs.Authorization;
using Core.Shared.Enums.Authorization;
using Core.Shared.Results;
using EPM.Application.Abstractions;
using EPM.Application.Abstractions.IndicatorValuePermissions;
using EPM.Application.DTOs.IndicatorValuePermissions;
using EPM.Domain.Entities;
using EPM.Domain.Enums;
using EPM.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System.Resources;

namespace EPM.Infrastructure.Services.IndicatorValuePermissions;

public class IndicatorValuePermissionService : IIndicatorValuePermissionService
{
    private const string ResourceKey = "epm.indicatorvalue";

    private readonly IAuthorizationPublicService _auth;
    private readonly IAccessInquiryService _accessInquiry;
    private readonly IEpmUnitOfWork<EpmDbContext> _uow;
    private readonly ILogger<IndicatorValuePermissionService> _logger;

    public IndicatorValuePermissionService(
        IAuthorizationPublicService auth,
        IAccessInquiryService accessInquiry,
         IEpmUnitOfWork<EpmDbContext> uow,
        ILogger<IndicatorValuePermissionService> logger)
    {
        _auth = auth;
        _accessInquiry = accessInquiry;
        _uow = uow;
        _logger = logger;
    }

    // ═══════════ List ═══════════

    public async Task<PagedResult<IndicatorValuePermissionDto>> GetListAsync(
    string? searchText,
    IReadOnlyList<Guid>? indicatorIds,
    IReadOnlyList<Guid>? personIds,
    IReadOnlyList<Guid>? postIds,
    int? take,
    int? skip,
    CancellationToken ct = default)
    {
        // ─── resolve personIds + postIds → FkPermissionAssigneeIds ───
        var assigneeIds = new List<Guid>();

        if (personIds?.Count > 0)
        {
            foreach (var partyId in personIds.Distinct())
            {
                // Party's own Fk
                try
                {
                    var partyAssigneeId = await _auth.GetAssigneeAsync(AssigneeType.Party, partyId, ct);
                    assigneeIds.Add(partyAssigneeId);
                }
                catch (Exception ex)
                {
                    _logger.LogDebug(ex, "Party {PartyId} has no assignee", partyId);
                }

                // User accounts of this party (NEW)
                try
                {
                    var userAssigneeIds = await _auth.GetUserPermissionAssigneeIdsByPartyIdAsync(partyId, ct);
                    if (userAssigneeIds != null && userAssigneeIds.Count > 0)
                        assigneeIds.AddRange(userAssigneeIds);
                }
                catch (Exception ex)
                {
                    _logger.LogDebug(ex, "Failed to get user accounts for party {PartyId}", partyId);
                }
            }
        }

        if (postIds?.Count > 0)
        {
            foreach (var postId in postIds.Distinct())
            {
                try
                {
                    var postAssigneeId = await _auth.GetAssigneeAsync(AssigneeType.Post, postId, ct);
                    assigneeIds.Add(postAssigneeId);
                }
                catch (Exception ex)
                {
                    _logger.LogDebug(ex, "Post {PostId} has no assignee", postId);
                }
            }
        }

        assigneeIds = assigneeIds.Distinct().ToList();

        // ─── indicatorIds → rule filter (بدون تغییر) ───
        string? ruleFieldName = null;
        IReadOnlyList<string>? ruleFieldValues = null;
        if (indicatorIds?.Count > 0)
        {
            ruleFieldName = "FkIndicatorId";
            ruleFieldValues = indicatorIds.Select(id => id.ToString()).ToList();
        }

        var result = await _auth.GetPermissionsAsync(
            new PublicGetPermissionsQuery(
                ResourceKey: ResourceKey,
                SearchText: searchText,
                AssigneeIds: assigneeIds.Count > 0 ? assigneeIds : null,
                RuleFieldName: ruleFieldName,
                RuleFieldValues: ruleFieldValues,
                Take: take,
                Skip: skip),
            ct);

    // ─── جمع‌آوری همه‌ی indicatorIds از تمام FkIndicatorId rules (multi-rule Direct) ───
    var directIndicatorIds = result.Items
            .SelectMany(p => p.Rules
                .Where(r => string.IsNullOrEmpty(r.JoinEntity) && r.FieldName == "FkIndicatorId")
                .Where(r => Guid.TryParse(r.Value, out _))
                .Select(r => Guid.Parse(r.Value!)))
            .Distinct()
            .ToList();

        var indicatorTitles = await LoadIndicatorTitlesAsync(directIndicatorIds, ct);

        var assigneeEntityIds = await ResolveAssigneeEntityIdsAsync(result.Items, ct);

        var dtos = result.Items
            .Select(p => MapToDto(p, indicatorTitles, assigneeEntityIds))
            .ToList();

        return new PagedResult<IndicatorValuePermissionDto>(dtos, result.TotalCount);
    }

    public async Task<IndicatorValuePermissionDto?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        var p = await _auth.GetPermissionByIdAsync(id, ct);
        if (p == null) return null;

        var indicatorIds = p.Rules
            .Where(r => string.IsNullOrEmpty(r.JoinEntity) && r.FieldName == "FkIndicatorId")
            .Where(r => Guid.TryParse(r.Value, out _))
            .Select(r => Guid.Parse(r.Value!))
            .ToList();

        var indicatorTitles = await LoadIndicatorTitlesAsync(indicatorIds, ct);
        var assigneeEntityIds = await ResolveAssigneeEntityIdsAsync(new[] { p }, ct);

        return MapToDto(p, indicatorTitles, assigneeEntityIds);
    }

    // ═══════════ Create ═══════════

    public async Task<Guid> CreateAsync(
        CreateIndicatorValuePermissionCommand cmd, CancellationToken ct = default)
    {
        var resourceId = await _auth.GetResourceIdByKeyAsync(ResourceKey, ct);
        if (resourceId == null)
            throw new InvalidOperationException(
                $"Resource «{ResourceKey}» در ماژول Authorization تعریف نشده است.");

        var assigneeId = await _auth.GetAssigneeAsync(cmd.AssigneeType, cmd.EntityId, ct);

        var rules = BuildRulesForMode(
            cmd.Mode, cmd.IndicatorIds, cmd.ValueTypes,
            cmd.ConditionField, cmd.ConditionJoin,
            cmd.ConditionOperator, cmd.ConditionValue);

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

    public async Task<bool> UpdateAsync(
        UpdateIndicatorValuePermissionCommand cmd, CancellationToken ct = default)
    {
        var rules = BuildRulesForMode(
            cmd.Mode, cmd.IndicatorIds, cmd.ValueTypes,
            cmd.ConditionField, cmd.ConditionJoin,
            cmd.ConditionOperator, cmd.ConditionValue);

        var request = new PublicUpdatePermissionRequest(
            PermissionId: cmd.Id,
            Effect: cmd.Effect,
            Rules: rules,
            EffectiveFrom: cmd.EffectiveFrom,
            ExpiresAt: cmd.ExpiresAt,
            IsActive: cmd.IsActive,
            Description: cmd.Description);

        return await _auth.UpdatePermissionAsync(request, ct);
    }

    public Task<bool> DeleteAsync(Guid id, CancellationToken ct = default) =>
        _auth.DeletePermissionAsync(id, ct);

    // ═══════════ CheckAccess ═══════════

    public async Task<AccessInquiryResult> CheckAccessAsync(
        Guid userId,
        Guid indicatorId,
        PermissionAction? action,
        CancellationToken ct = default)
    {
        var indicator = await _uow.Indicators.GetByIdUnfilteredAsync(indicatorId);
        if (indicator == null)
            throw new KeyNotFoundException($"شاخص «{indicatorId}» پیدا نشد.");

        var baseContext = BuildContextValues(indicator);
        var actions = action.HasValue
            ? new List<PermissionAction> { action.Value }
            : null;

        // ─── build user context ONCE ───
        var userContext = await _accessInquiry.BuildUserContextAsync(userId, ct);

        var allDecisions = new List<ActionDecision>();
        var allApplied = new Dictionary<(Guid PermissionId, int? ValueType), AppliedPermission>();

        // ─── evaluate for each IndicatorValueType ───
        foreach (var vt in Enum.GetValues<IndicatorValueType>())
        {
            var ctxWithType = new Dictionary<string, object?>(baseContext, StringComparer.OrdinalIgnoreCase)
            {
                ["Type"] = vt,
            };

            var result = _accessInquiry.Evaluate(userContext, ResourceKey, actions, ctxWithType);

            foreach (var d in result.Decisions)
            {
                allDecisions.Add(new ActionDecision
                {
                    Action = d.Action,
                    ValueType = (int)vt,
                    ValueTypeLabel = GetValueTypeLabel(vt),
                    Decision = d.Decision,
                    IsUnconditional = d.IsUnconditional,
                    Conditions = d.Conditions,
                });
            }

            foreach (var ap in result.AppliedPermissions)
            {
                var key = (ap.PermissionId, (int?)vt);
                if (!allApplied.ContainsKey(key))
                {
                    ap.ValueType = (int)vt;
                    allApplied[key] = ap;
                }
            }
        }

        // ─── populate EntityId ───
        var fkToEntityCache = new Dictionary<(AssigneeType, Guid), Guid?>();
        foreach (var ap in allApplied.Values)
        {
            var key = (ap.AssigneeType, ap.AssigneeId);
            if (!fkToEntityCache.TryGetValue(key, out var entityId))
            {
                try
                {
                    entityId = await _auth.ResolveAssigneeIdAsync(ap.AssigneeType, ap.AssigneeId, ct);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex,
                        "Resolve entityId failed for {Type}/{Fk}.", ap.AssigneeType, ap.AssigneeId);
                    entityId = null;
                }
                fkToEntityCache[key] = entityId;
            }
            ap.EntityId = entityId;
        }

        return new AccessInquiryResult
        {
            UserId = userId,
            ResourceKey = ResourceKey,
            Decisions = allDecisions,
            AppliedPermissions = allApplied.Values.ToList(),
        };
    }

    private static string GetValueTypeLabel(IndicatorValueType vt) => vt switch
    {
        IndicatorValueType.Nothing => "بدون نوع",
        IndicatorValueType.Foresight => "پیش‌بینی",
        IndicatorValueType.Target => "هدف",
        IndicatorValueType.Performance => "عملکرد",
        _ => vt.ToString(),
    };
    // ═══════════ Helpers ═══════════

    private async Task<Dictionary<Guid, Guid>> ResolveAssigneeEntityIdsAsync(
            IReadOnlyList<PublicPermissionDto> items, CancellationToken ct)
    {
        var byId = items
            .GroupBy(p => p.AssigneeId)
            .ToDictionary(g => g.Key, g => g.First().AssigneeType);

        var map = new Dictionary<Guid, Guid>(byId.Count);
        foreach (var (assigneeId, type) in byId)
        {
            try
            {
                map[assigneeId] = await _auth.ResolveAssigneeIdAsync(type, assigneeId, ct);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex,
                    "Resolve entityId failed for {Type}/{Fk}.", type, assigneeId);
                map[assigneeId] = Guid.Empty;
            }
        }
        return map;
    }

    private async Task<Dictionary<Guid, string>> LoadIndicatorTitlesAsync(
        IEnumerable<Guid> indicatorIds, CancellationToken ct)
    {
        var ids = indicatorIds.Distinct().ToList();
        if (ids.Count == 0) return new();

        var list = await _uow.Indicators.AsQueryableUnfiltered()
            .Where(i => ids.Contains(i.Id))
            .Select(i => new { i.Id, i.Title })
            .ToListAsync(ct);

        return list.ToDictionary(x => x.Id, x => x.Title ?? string.Empty);
    }

    private static Dictionary<string, object?> BuildContextValues(Indicator i)
    {
        return new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase)
        {
            ["FkIndicatorId"] = i.Id,
            ["Indicator.Id"] = i.Id,
            ["Indicator.Code"] = i.Code,
            ["Indicator.Title"] = i.Title,
            ["Indicator.Description"] = i.Description,
            ["Indicator.Type"] = i.Type,
            ["Indicator.Manuality"] = i.Manuality,
            ["Indicator.Period"] = i.Period,
            ["Indicator.Measure"] = i.Measure,
            ["Indicator.Desirability"] = i.Desirability,
            ["Indicator.IsCurrent"] = i.IsCurrent,
            ["Indicator.LkpForm"] = i.LkpForm,
            ["Indicator.Formula"] = i.Formula,
            ["Indicator.EffectiveFrom"] = i.EffectiveFrom,
            ["Indicator.EffectiveTo"] = i.EffectiveTo,
            ["Indicator.OwnerOrganizationUnitId"] = i.OwnerOrganizationUnitId,
            ["Indicator.OwnerPersonId"] = i.OwnerPersonId,
            ["Indicator.OwnerPositionId"] = i.OwnerPositionId,
            ["Indicator.OwnerUserId"] = i.OwnerUserId,
        };
    }

    // ═══════════ Mapping ═══════════

    private static IndicatorValuePermissionDto MapToDto(
        PublicPermissionDto p,
        Dictionary<Guid, string> indicatorTitles,
        Dictionary<Guid, Guid> assigneeEntityIds)
    {
        var dto = new IndicatorValuePermissionDto
        {
            Id = p.Id,
            Code = p.Code,   // ← NEW

            AssigneeType = p.AssigneeType,
            EntityId = assigneeEntityIds.TryGetValue(p.AssigneeId, out var eid) ? eid : Guid.Empty,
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

        if (p.Rules.Count == 0)
        {
            dto.Mode = "Custom";
            return dto;
        }

        // ═══════════ Direct — FkIndicatorId rule(s) ═══════════
        var directRules = p.Rules
            .Where(r => string.IsNullOrEmpty(r.JoinEntity) && r.FieldName == "FkIndicatorId")
            .ToList();

        if (directRules.Count > 0)
        {
            dto.Mode = "Direct";
            dto.IndicatorIds = directRules
                .Where(r => Guid.TryParse(r.Value, out _))
                .Select(r => Guid.Parse(r.Value!))
                .ToList();

            dto.IndicatorTitles = dto.IndicatorIds
                .Select(id => indicatorTitles.TryGetValue(id, out var t) ? t : "")
                .ToList();

            // optional ValueTypes (Type rule on IndicatorValue)
            var typeRules = p.Rules
                .Where(r => string.IsNullOrEmpty(r.JoinEntity) && r.FieldName == "Type")
                .ToList();

            if (typeRules.Count > 0)
            {
                dto.ValueTypes = typeRules
                    .Where(r => int.TryParse(r.Value, out _))
                    .Select(r => int.Parse(r.Value!))
                    .ToList();
            }

            return dto;
        }

        // ═══════════ single-rule Conditional / ConditionalIndicator ═══════════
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

        if (rule.JoinEntity == "Indicator")
        {
            dto.Mode = "ConditionalIndicator";
            dto.ConditionField = rule.FieldName;
            dto.ConditionJoin = rule.JoinEntity;
            dto.ConditionOperator = rule.Operator.ToString();
            dto.ConditionValue = rule.Value;
            return dto;
        }

        if (string.IsNullOrEmpty(rule.JoinEntity))
        {
            dto.Mode = "Conditional";
            dto.ConditionField = rule.FieldName;
            dto.ConditionOperator = rule.Operator.ToString();
            dto.ConditionValue = rule.Value;
            return dto;
        }

        dto.Mode = "Custom";
        return dto;
    }

    // ═══════════ Build Rules ═══════════

    private static List<PublicRuleInput> BuildRulesForMode(
        string mode,
        List<Guid>? indicatorIds,
        List<int>? valueTypes,
        string? conditionField,
        string? conditionJoin,
        string? conditionOperator,
        string? conditionValue)
    {
        // ─── Direct ───
        if (string.Equals(mode, "Direct", StringComparison.OrdinalIgnoreCase))
        {
            if (indicatorIds == null || indicatorIds.Count == 0)
                throw new InvalidOperationException(
                    "برای حالت Direct، انتخاب حداقل یک شاخص الزامی است.");

            var rules = new List<PublicRuleInput>();

            // Group 1: FkIndicatorId rules (OR within group)
            foreach (var id in indicatorIds.Distinct())
            {
                rules.Add(new(
                    FieldName: "FkIndicatorId",
                    Operator: ComparisonOperator.Equal,
                    Value: id.ToString(),
                    LogicalOperator: LogicalOperator.OR, GroupOrder: 1,
                    JoinLocalKey: null, JoinForeignKey: null, JoinEntity: null));
            }

            // Group 2: Type rules (OR) — skip اگر null/empty/all-4
            if (valueTypes != null && valueTypes.Count > 0)
            {
                var distinct = valueTypes.Distinct().ToList();
                int totalEnumValues = Enum.GetValues<IndicatorValueType>().Length;

                // اگر همه‌ی 4 نوع انتخاب شد، شرط را نساز (معادل همه‌چیز)
                if (distinct.Count < totalEnumValues)
                {
                    foreach (var vt in distinct)
                    {
                        rules.Add(new(
                            FieldName: "Type",
                            Operator: ComparisonOperator.Equal,
                            Value: vt.ToString(),
                            LogicalOperator: LogicalOperator.OR, GroupOrder: 2,
                            JoinLocalKey: null, JoinForeignKey: null, JoinEntity: null));
                    }
                }
            }

            return rules;
        }

        // ─── Conditional (IndicatorValue field) ───
        if (string.Equals(mode, "Conditional", StringComparison.OrdinalIgnoreCase))
        {
            if (string.IsNullOrWhiteSpace(conditionField))
                throw new InvalidOperationException("برای حالت Conditional، انتخاب فیلد شرط الزامی است.");
            if (conditionValue == null)
                throw new InvalidOperationException("برای حالت Conditional، مقدار شرط الزامی است.");

            var op = Enum.TryParse<ComparisonOperator>(conditionOperator, out var parsed)
                ? parsed : ComparisonOperator.Equal;

            return new List<PublicRuleInput>
            {
                new(
                    FieldName: conditionField,
                    Operator: op,
                    Value: conditionValue,
                    LogicalOperator: null, GroupOrder: 1,
                    JoinLocalKey: null, JoinForeignKey: null, JoinEntity: null),
            };
        }

        // ─── ConditionalIndicator (Indicator field via join) ───
        if (string.Equals(mode, "ConditionalIndicator", StringComparison.OrdinalIgnoreCase))
        {
            if (string.IsNullOrWhiteSpace(conditionField))
                throw new InvalidOperationException("برای حالت ConditionalIndicator، انتخاب فیلد شرط الزامی است.");
            if (conditionValue == null)
                throw new InvalidOperationException("برای حالت ConditionalIndicator، مقدار شرط الزامی است.");

            var op = Enum.TryParse<ComparisonOperator>(conditionOperator, out var parsed)
                ? parsed : ComparisonOperator.Equal;

            return new List<PublicRuleInput>
            {
                new(
                    FieldName: conditionField,
                    Operator: op,
                    Value: conditionValue,
                    LogicalOperator: null, GroupOrder: 1,
                    JoinLocalKey: "FkIndicatorId",
                    JoinForeignKey: "Id",
                    JoinEntity: "Indicator"),
            };
        }

        throw new InvalidOperationException(
            $"Mode نامعتبر: «{mode}». مقادیر مجاز: Direct، Conditional، ConditionalIndicator.");
    }
}