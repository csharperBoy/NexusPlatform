using Core.Application.Abstractions.Authorization.PublicService;
using Core.Shared.DTOs.Authorization;
using Core.Shared.Enums.Authorization;
using Core.Shared.Results;
using EPM.Application.Abstractions;
using EPM.Application.Abstractions.IndicatorValuePermissions;
using EPM.Application.DTOs.IndicatorValuePermissions;
using EPM.Domain.Entities;
using EPM.Infrastructure.Data;   // ← برای EpmUnitOfWork (نام namespace را مطابق پروژه‌ات تطبیق بده)
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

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
        var assigneeIds = new List<Guid>();
        if (personIds?.Count > 0) assigneeIds.AddRange(personIds);
        if (postIds?.Count > 0) assigneeIds.AddRange(postIds);
        assigneeIds = assigneeIds.Distinct().ToList();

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

        // ─── resolve indicator titles — از UoW، unfiltered ───
        var directIndicatorIds = result.Items
            .Where(p => p.Rules.Count == 1
                        && string.IsNullOrEmpty(p.Rules[0].JoinEntity)
                        && p.Rules[0].FieldName == "FkIndicatorId"
                        && Guid.TryParse(p.Rules[0].Value, out _))
            .Select(p => Guid.Parse(p.Rules[0].Value!))
            .Distinct()
            .ToList();

        var indicatorTitles = new Dictionary<Guid, string>();
        if (directIndicatorIds.Any())
        {
            var query = _uow.Indicators.AsQueryableUnfiltered()
                .Where(i => directIndicatorIds.Contains(i.Id))
                .Select(i => new { i.Id, i.Title });

            var list = await query.ToListAsync(ct);
            foreach (var i in list)
                indicatorTitles[i.Id] = i.Title ?? string.Empty;
        }

        var dtos = result.Items
            .Select(p => MapToDto(p, indicatorTitles))
            .ToList();

        return new PagedResult<IndicatorValuePermissionDto>(dtos, result.TotalCount);
    }

    public async Task<IndicatorValuePermissionDto?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        var p = await _auth.GetPermissionByIdAsync(id, ct);
        if (p == null) return null;

        var indicatorTitles = new Dictionary<Guid, string>();
        if (p.Rules.Count == 1
            && string.IsNullOrEmpty(p.Rules[0].JoinEntity)
            && p.Rules[0].FieldName == "FkIndicatorId"
            && Guid.TryParse(p.Rules[0].Value, out var indId))
        {
            var found = await _uow.Indicators.AsQueryableUnfiltered()
                .Where(i => i.Id == indId)
                .Select(i => i.Title)
                .FirstOrDefaultAsync(ct);
            if (found != null) indicatorTitles[indId] = found;
        }

        return MapToDto(p, indicatorTitles);
    }

    // ═══════════ Create ═══════════

    public async Task<Guid> CreateAsync(
        CreateIndicatorValuePermissionCommand cmd, CancellationToken ct = default)
    {
        var resourceId = await _auth.GetResourceIdByKeyAsync(ResourceKey, ct);
        if (resourceId == null)
            throw new InvalidOperationException(
                $"Resource «{ResourceKey}» در ماژول Authorization تعریف نشده است.");

        var assigneeId = await _auth.GetOrCreateAssigneeAsync(
            cmd.AssigneeType, cmd.AssigneeId, ct);

        var rules = BuildRulesForMode(
            cmd.Mode, cmd.IndicatorId,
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
            cmd.Mode, cmd.IndicatorId,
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
        // ─── indicator را بگیر — unfiltered (ادمین باید بتواند هر شاخصی را استعلام کند) ───
        var indicator = await _uow.Indicators.GetByIdUnfilteredAsync(indicatorId);
        if (indicator == null)
            throw new KeyNotFoundException($"شاخص «{indicatorId}» پیدا نشد.");

        // ─── context values ───
        var contextValues = BuildContextValues(indicator);

        // ─── inquiry ───
        var actions = action.HasValue
            ? new List<PermissionAction> { action.Value }
            : null;

        return await _accessInquiry.EvaluateAsync(
            userId, ResourceKey, actions, contextValues, ct);
    }

    // ═══════════ Helpers ═══════════

    private static Dictionary<string, object?> BuildContextValues(Indicator i)
    {
        return new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase)
        {
            // Direct
            ["FkIndicatorId"] = i.Id,

            // Indicator fields (ConditionalIndicator)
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

            // Owner fields (Scope join on Indicator)
            ["Indicator.OwnerOrganizationUnitId"] = i.OwnerOrganizationUnitId,
            ["Indicator.OwnerPersonId"] = i.OwnerPersonId,
            ["Indicator.OwnerPositionId"] = i.OwnerPositionId,
            ["Indicator.OwnerUserId"] = i.OwnerUserId,
        };
    }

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

        if (p.Rules.Count == 0 || p.Rules.Count > 1)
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

        // ─── Direct ───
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

        // ─── ConditionalIndicator ───
        if (rule.JoinEntity == "Indicator")
        {
            dto.Mode = "ConditionalIndicator";
            dto.ConditionField = rule.FieldName;
            dto.ConditionJoin = rule.JoinEntity;
            dto.ConditionOperator = rule.Operator.ToString();
            dto.ConditionValue = rule.Value;
            return dto;
        }

        // ─── Conditional ───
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

    private static List<PublicRuleInput> BuildRulesForMode(
        string mode,
        Guid? indicatorId,
        string? conditionField,
        string? conditionJoin,
        string? conditionOperator,
        string? conditionValue)
    {
        // ─── Direct ───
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
                    LogicalOperator: null, GroupOrder: null,
                    JoinLocalKey: null, JoinForeignKey: null, JoinEntity: null),
            };
        }

        // ─── Conditional (IndicatorValue field, NO join) ───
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
                    LogicalOperator: null, GroupOrder: null,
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
                    LogicalOperator: null, GroupOrder: null,
                    JoinLocalKey: "FkIndicatorId",
                    JoinForeignKey: "Id",
                    JoinEntity: "Indicator"),
            };
        }

        throw new InvalidOperationException(
            $"Mode نامعتبر: «{mode}». مقادیر مجاز: Direct، Conditional، ConditionalIndicator.");
    }
}