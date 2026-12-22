using Core.Application.Abstractions.People;
using Core.Application.Abstractions.Security;
using Core.Shared.DTOs.HR;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Core.Application.Abstractions.HR
{
    public static class ServiceCollectionExtensions
    {
        public static IServiceCollection HR_NullServiceInject(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddScoped<IPostPublicService, NullOrgChartService>();
            services.AddScoped<IEmploymentPublicService, NullEmploymentService>();
            return services;
        }
    }
    
    public class NullOrgChartService : IPostPublicService
    {
        public Task<IEnumerable<PostInfoDto>> GetByContactProfileIds(List<Guid> postProfileIds)
        {
            throw new NotImplementedException();
        }

        public Task<List<Guid?>?> GetEmploymentOrganizeId(Guid? employmentId)
        {
            return Task.FromResult<List<Guid?>?>(null);
        }


        public Task<List<Guid>?> GetEmploymentPostsId(Guid? employmentId)
        {
            return Task.FromResult<List<Guid>?>(null);
        }

        public Task<List<Guid>?> GetEmploymentPostsPermissionAssigneeId(Guid? employmentId)
        {
            return null;
        }

        public Task<Guid> GetPostPermissionAssigneeIdAsync(Guid postId)
        {
            throw new NotImplementedException();
        }

        public Task<Guid?> ResolvePostPermissionAssigneeIdAsync(Guid asigneeId)
        {
            throw new NotImplementedException();
        }

        public Task<Guid?> ResolvePostPermissionAssigneeIdAsync(Guid assigneeId, CancellationToken ct = default)
        {
            throw new NotImplementedException();
        }
    }
    public class NullEmploymentService : IEmploymentPublicService
    {
        public Task<Guid?> GetEmploymentId(Guid? personId)
        {
            return Task.FromResult<Guid?>(null);
        }

        public Task<IEnumerable<EmploymentFullDto>> GetFullInfoAsync()
        {
            throw new NotImplementedException();
        }

        public async Task SaveAsync()
        {
            await Task.CompletedTask;
        }
    }
    public class NullLocationService : ILocationPublicService
    {
        public Task<List<LocationInfoDto>> GetByContactProfileIds(List<Guid> postProfileIds)
        {
            throw new NotImplementedException();
        }

        public async Task SaveAsync()
        {
            await Task.CompletedTask;
        }
    }
}
