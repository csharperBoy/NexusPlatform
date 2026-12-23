using Core.Shared.Enums.Authorization;

namespace EPM.Application.DTOs.IndicatorValuePermissions;

public class IndicatorValuePermissionDto
{
    public Guid Id { get; set; }
    public string? Code { get; set; }   // ← NEW

    public AssigneeType AssigneeType { get; set; }
    public Guid EntityId { get; set; }

    public PermissionEffect Effect { get; set; }
    public PermissionAction Action { get; set; }

    public string Mode { get; set; } = "Custom";

    // ─── Direct (پشتیبانی چند شاخص) ───
    public List<Guid>? IndicatorIds { get; set; }
    public List<string>? IndicatorTitles { get; set; }
    public List<int>? ValueTypes { get; set; }

    // ─── Conditional / ConditionalIndicator ───
    public string? ConditionField { get; set; }
    public string? ConditionJoin { get; set; }
    public string? ConditionOperator { get; set; }
    public string? ConditionValue { get; set; }

    public bool IsActive { get; set; }
    public DateTime? EffectiveFrom { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public string? Description { get; set; }
    public bool IsValid { get; set; }
}