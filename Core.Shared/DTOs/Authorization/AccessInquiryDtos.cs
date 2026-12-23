using Core.Shared.Enums.Authorization;

namespace Core.Shared.DTOs.Authorization
{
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
        /// <summary>Allow | Deny | Conditional | NoPermission</summary>
        public string Decision { get; set; } = "NoPermission";
        public bool IsUnconditional { get; set; }
        public List<string> Conditions { get; set; } = new();
    }

    public class AppliedPermission
    {
        public Guid PermissionId { get; set; }
        public AssigneeType AssigneeType { get; set; }
        /// <summary>Fk — internal PermissionAssignee.Id</summary>
        public Guid AssigneeId { get; set; }
        /// <summary>EntityId — resolved by caller (EPM) — User.Id / Post.Id / Role.Id / Party.Id</summary>
        public Guid? EntityId { get; set; }
        public PermissionAction Action { get; set; }
        public PermissionEffect Effect { get; set; }
        public string Mode { get; set; } = "Custom";
        public bool RulesMatch { get; set; }
        public bool ScopeMatch { get; set; }
        public bool IsEffective { get; set; }
        public string? FailureReason { get; set; }
    }
}
