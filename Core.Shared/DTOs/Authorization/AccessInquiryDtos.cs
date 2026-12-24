using Core.Shared.Enums.Authorization;

namespace Core.Shared.DTOs.Authorization;

public class AccessInquiryResult
{
    public Guid UserId { get; set; }
    public string ResourceKey { get; set; } = string.Empty;
    public List<ActionDecision> Decisions { get; set; } = new();
    public List<AppliedPermission> AppliedPermissions { get; set; } = new();
}

public class ActionDecision
{
    public PermissionAction Action { get; set; }

    /// <summary>اختیاری — اگر evaluation per value type انجام شده باشد</summary>
    public int? ValueType { get; set; }
    public string? ValueTypeLabel { get; set; }

    /// <summary>Allow | Deny | Conditional | NoPermission</summary>
    public string Decision { get; set; } = "NoPermission";
    public bool IsUnconditional { get; set; }
    public List<string> Conditions { get; set; } = new();
}

public class AppliedPermission
{
    public Guid PermissionId { get; set; }
    public string? Code { get; set; }   // ← NEW

    public AssigneeType AssigneeType { get; set; }
    public Guid AssigneeId { get; set; }
    public Guid? EntityId { get; set; }
    public PermissionAction Action { get; set; }
    public PermissionEffect Effect { get; set; }
    public string Mode { get; set; } = "Custom";
    // ─── Display config از rules ───
    public List<Guid>? IndicatorIds { get; set; }
    public List<int>? ValueTypes { get; set; }
    public string? ConditionField { get; set; }
    public string? ConditionJoin { get; set; }
    public string? ConditionValue { get; set; }

    public bool RulesMatch { get; set; }
    public bool ScopeMatch { get; set; }
    public bool IsEffective { get; set; }
    public string? FailureReason { get; set; }

    /// <summary>اختیاری — اگر evaluation per value type انجام شده باشد</summary>
    public int? ValueType { get; set; }

    /// <summary>شرایط (value-level rules) — برای نمایش per-permission</summary>
    public List<string> Conditions { get; set; } = new();
}