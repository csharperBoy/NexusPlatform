using Authorization.Application.Interfaces.Service;
using Core.Shared.DTOs.Authorization;
using Core.Shared.Results;
using MediatR;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Resources;
using System.Text;
using System.Threading.Tasks;

namespace Authorization.Application.Queries.Permissions
{

    public record GetResourcePermissions(string ResourceKey)
     : IRequest<Result<ResourcePermissions>>;

    public class GetResourcePermissionsHandler : IRequestHandler<GetResourcePermissions, Result<ResourcePermissions>>
    {
        private readonly ILogger<GetResourcePermissionsHandler> _logger;

        public GetResourcePermissionsHandler(
            ILogger<GetResourcePermissionsHandler> logger)
        {
            _logger = logger;
        }

        public async Task<Result<ResourcePermissions>> Handle(
            GetResourcePermissions request,
            CancellationToken cancellationToken)
        {
            try
            {

                var result = new ResourcePermissions(true, true, true, true);
                return Result<ResourcePermissions>.Ok(result);
            }
            catch (Exception ex)
            {
                return Result<ResourcePermissions>.Fail(ex.Message);
            }
        }
    }
}
