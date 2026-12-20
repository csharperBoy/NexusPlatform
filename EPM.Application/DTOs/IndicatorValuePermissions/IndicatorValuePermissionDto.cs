using Core.Shared.Enums.Authorization;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace EPM.Application.DTOs.IndicatorValuePermissions;

public class IndicatorValuePermissionDto
{
    public Guid Id { get; set; }                    // Permission.Id
    public AssigneeType AssigneeType { get; set; }
    public Guid AssigneeId { get; set; }

    public PermissionEffect Effect { get; set; }
    public PermissionAction Action { get; set; }

    /** Direct | Conditional | Custom */
    public string Mode { get; set; } = "Custom";

    // ─── Direct ───
    public Guid? IndicatorId { get; set; }
    public string? IndicatorTitle { get; set; }

    // ─── Conditional ───
    public string? ConditionField { get; set; }
    public string? ConditionJoin { get; set; }      // null → local
    public string? ConditionOperator { get; set; }  // "Equal" | ...
    public string? ConditionValue { get; set; }

    public bool IsActive { get; set; }
    public DateTime? EffectiveFrom { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public string? Description { get; set; }

    /** Active + within effective/expiry dates */
    public bool IsValid { get; set; }
}