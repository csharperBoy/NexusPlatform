using Core.Application.Abstractions.Caching.PublicService;
using Core.Application.Common.Events;
using Core.Domain.Common;
using EPM.Application.Helper;
using Microsoft.Extensions.Logging;
using Polly;
using Polly.Registry;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace EPM.Application.Events.Categories
{
    
    public class ChangeCategoryEvent : IDomainEvent
    {

        public Guid Id { get; }


        public ChangeCategoryEvent(

    Guid Id
            )
        {
            this.Id = Id;
        }

        public DateTime OccurredOn => DateTime.UtcNow;
    }

    public class ChangeCategoryEventHandler : DomainEventHandler<ChangeCategoryEvent>
    {
        private readonly ICachePublicService _cacheService;
        private readonly IReadOnlyPolicyRegistry<string> _policies;
        public ChangeCategoryEventHandler(
            ICachePublicService cacheService, ILogger<DomainEventHandler<ChangeCategoryEvent>> logger, IReadOnlyPolicyRegistry<string> policies) : base(logger) // لاگ استاندارد از کلاس پایه
        {
            _policies = policies;
            _cacheService = cacheService;
        }

        // فقط منطق اصلی هندل کردن رویداد اینجا نوشته می‌شود

        protected override async Task HandleEventAsync(ChangeCategoryEvent _event, CancellationToken cancellationToken)
        {
            _logger.LogInformation("ChangeCategoryEventHandler In Contact Start!!!");
            var policy = _policies.Get<IAsyncPolicy>("DefaultRetry");
            await policy.ExecuteAsync(async ct =>
            {
                await _cacheService.RemoveByPatternAsync($"{EpmCacheKeyHelper.epm_Category}:*");
            }, cancellationToken);
        }


    }
}
