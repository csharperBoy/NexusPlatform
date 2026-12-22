using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Core.Application.Abstractions.Identity.PublicService
{
    public interface IRolePublicService
    {
        Task<Guid> GetAdminRolePermissionAssigneeIdAsync(CancellationToken cancellationToken = default);

        Task<List<Guid>> GetAllUserRolesPermissionAssigneeId(Guid id);
        Task<Guid> GetAdminRoleIdAsync(CancellationToken cancellationToken = default);
        Task<List<Guid>> GetAllUserRolesId(Guid userId);
        Task<Guid> GetRolePermissionAssigneeIdAsync(Guid roleId);

        Task<Guid?> ResolveRolePermissionAssigneeIdAsync(Guid asigneeId, CancellationToken ct = default);
        // 📌 دریافت نقش‌های کاربر بر اساس UserId
        //Task<IList<string>> GetUserRolesAsync(Guid userId); 

    }
}
