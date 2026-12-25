using Authorization.Domain.Entities;
 
using Core.Domain.Specifications;
using Core.Shared.Enums.Authorization;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Authorization.Domain.Specifications
{
    public class UserPermissionsSpec : BaseSpecification<Permission>
    {
        public UserPermissionsSpec(
            Guid userPermissionAssigneeId,
            Guid? partyPermissionAssigneeId,
            List<Guid>? postPermissionAssigneeIds,
            List<Guid>? rolePermissionAssigneeIds,
            DateTime nowUtc )
            : base(p =>
                (p.ExpiresAt == null || p.ExpiresAt > nowUtc) &&
                (p.EffectiveFrom == null || p.EffectiveFrom <= nowUtc) &&
                (
                    p.FkPermissionAssigneeId == userPermissionAssigneeId ||
                    (partyPermissionAssigneeId.HasValue &&
                        p.FkPermissionAssigneeId == partyPermissionAssigneeId.Value) ||
                    (postPermissionAssigneeIds != null &&
                        postPermissionAssigneeIds.Contains(p.FkPermissionAssigneeId)) ||
                    (rolePermissionAssigneeIds != null &&
                        rolePermissionAssigneeIds.Contains(p.FkPermissionAssigneeId))
                ))
        {
            AddInclude(p => p.Resource);
            AddInclude(p => p.PermissionAssignee);
            AddInclude(p => p.Rules);
            // اگر Rules collection است:
            // AddSplitQuery(); // یا در سطح کوئری خارج از Spec
        }
    }
}
