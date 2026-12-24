using Authorization.Domain.Events;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Application.Common.Events;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Authorization.Application.EventHandlers
{
  
    public class PermissionChangedEventHandler
        : DomainEventHandler<PermissionChangedEvent>
    {
        private readonly ICachePublicService _cacheService;

        public PermissionChangedEventHandler(
            ICachePublicService cacheService,
            ILogger<DomainEventHandler<PermissionChangedEvent>> logger) : base(logger)
        {
            _cacheService = cacheService;
        }

        protected override async Task HandleEventAsync(
            PermissionChangedEvent evt, CancellationToken ct)
        {
            //await _cacheService.RemoveByPatternAsync("auth:scope:*");
        }
    }
}
