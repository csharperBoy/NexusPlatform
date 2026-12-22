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

        Task<Guid?> ResolveUserPermissionAssigneeIdAsync(Guid asigneeId, CancellationToken ct = default);
    }
}
