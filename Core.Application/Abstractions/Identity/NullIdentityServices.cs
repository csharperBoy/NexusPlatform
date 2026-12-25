using Core.Application.Abstractions.Identity.PublicService;
using Core.Application.Abstractions.Security;
using Core.Application.Context;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Core.Application.Abstractions.Identity
{
    public static class ServiceCollectionExtensions
    {
        public static IServiceCollection Identity_NullServiceInject(this IServiceCollection services, IConfiguration configuration)
        {

            services.AddScoped<IRolePublicService, NullRoleService>();
            services.AddScoped<IUserPublicService, NullUserService>();
            return services;
        }
    }


    public class NullRoleService : IRolePublicService
    {
        public Task<Guid> GetAdminRoleIdAsync(CancellationToken cancellationToken = default)
        {
            return null;
        }

        public Task<Guid> GetAdminRolePermissionAssigneeIdAsync(CancellationToken cancellationToken = default)
        {
            return null;
        }

        public Task<List<Guid>> GetAllUserRolesId(Guid userId)
        {
            return null;
        }

        public Task<List<Guid>> GetAllUserRolesPermissionAssigneeId(Guid id)
        {
            throw new NotImplementedException();
        }

        public Task<Guid> GetRolePermissionAssigneeIdAsync(Guid roleId)
        {
            throw new NotImplementedException();
        }

        public Task<IList<string>> GetUserRolesAsync(Guid userId)
        {
            return null;
        }

        public Task<Guid?> ResolveRolePermissionAssigneeIdAsync(Guid asigneeId)
        {
            throw new NotImplementedException();
        }

        public Task<Guid?> ResolveRolePermissionAssigneeIdAsync(Guid asigneeId, CancellationToken ct = default)
        {
            throw new NotImplementedException();
        }
    }
    public class NullUserService : IUserPublicService
    {
        public Task<UserDataContext> GetInitializerUserContext()
        {
            return null;
        }

        public Task<Guid?> GetPartyId(Guid userId)
        {
            return null;
        }

        public Task<Guid?> GetPersonId(Guid userId)
        {
            return null;
        }

        public Task<Guid> GetUserId(string userName)
        {
            return null;
        }

        public Task<string?> GetUserName(Guid userId)
        {
            return null;
        }

        public Task<Guid> GetUserPermissionAssigneeIdAsync(Guid userId)
        {
            return null;
        }

        public Task<IReadOnlyList<Guid>> GetUserPermissionAssigneeIdsByPartyIdAsync(Guid partyId, CancellationToken ct = default)
        {
            throw new NotImplementedException();
        }

        public Task<Guid?> ResolveUserPermissionAssigneeIdAsync(Guid asigneeId)
        {
            throw new NotImplementedException();
        }

        public Task<Guid?> ResolveUserPermissionAssigneeIdAsync(Guid asigneeId, CancellationToken ct = default)
        {
            throw new NotImplementedException();
        }
    }

    }
