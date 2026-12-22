using Core.Shared.Enums.Authorization;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Core.Shared.DTOs.Authorization
{
    public class AccessInquiryResult
    {
        public Guid UserId { get; set; }
        public string ResourceKey { get; set; } = string.Empty;

        /// <summary>تصمیم‌ها per action</summary>
        public List<ActionDecision> Decisions { get; set; } = new();

        /// <summary>همه‌ی مجوزهایی که در evaluation دخیل بودند (اعم از مؤثر یا نامؤثر)</summary>
        public List<AppliedPermission> AppliedPermissions { get; set; } = new();
    }

    public class ActionDecision
    {
        public PermissionAction Action { get; set; }
        /// <summary>Allow | Deny | Conditional | NoPermission</summary>
        public string Decision { get; set; } = "NoPermission";
        public bool IsUnconditional { get; set; }
        /// <summary>شرایط (برای Conditional) — مثلاً "Type = 156"</summary>
        public List<string> Conditions { get; set; } = new();
    }

    public class AppliedPermission
    {
        public Guid PermissionId { get; set; }
        public AssigneeType AssigneeType { get; set; }
        public Guid AssigneeId { get; set; }
        public PermissionAction Action { get; set; }
        public PermissionEffect Effect { get; set; }
        /// <summary>Direct | Conditional | ConditionalIndicator | Custom</summary>
        public string Mode { get; set; } = "Custom";
        public bool RulesMatch { get; set; }
        public bool ScopeMatch { get; set; }
        public bool IsEffective { get; set; }
        public string? FailureReason { get; set; }
    }
}
