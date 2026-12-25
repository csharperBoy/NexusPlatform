using Core.Application.Context;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Core.Application.Abstractions.Identity.PublicService
{
    public interface IUserPublicService
    {
        Task<Guid?> GetPartyId(Guid userId);
        Task<Guid> GetUserId(string userName);
        //Task<UserDataContext> GetInitializerUserContext();
        Task<string?> GetUserName(Guid userId);
        Task<Guid> GetUserPermissionAssigneeIdAsync(Guid userId);
        /// <summary>
        /// همه‌ی FkPermissionAssigneeId حساب‌های کاربری که به این Party متصل‌اند.
        /// برای فیلتر «شخص» در مدیریت مجوزها (شامل حساب‌های کاربری آن شخص).
        /// </summary>
        Task<IReadOnlyList<Guid>> GetUserPermissionAssigneeIdsByPartyIdAsync(
            Guid partyId, CancellationToken ct = default);
        Task<Guid?> ResolveUserPermissionAssigneeIdAsync(Guid asigneeId, CancellationToken ct = default);
    }
}
