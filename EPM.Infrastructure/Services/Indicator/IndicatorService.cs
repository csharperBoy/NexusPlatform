using Core.Application.Abstractions.Caching.PublicService;
using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.Abstractions;
using EPM.Application.Abstractions.Indicator;
using EPM.Application.DTOs.Indicator;
using EPM.Application.Events.Indicator;
using EPM.Application.Helper;
using EPM.Application.Specifications.Indicator;
using EPM.Domain.Enums;
using EPM.Infrastructure.Data;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using IndicatorEntity = EPM.Domain.Entities.Indicator; 

namespace EPM.Infrastructure.Services.Indicator
{    
    public class IndicatorService : IIndicatorCommandService, IIndicatorQueryService
    {
        private readonly IEpmUnitOfWork<EpmDbContext> _uow;
        private readonly ICachePublicService _cache;
        private readonly ILogger<IndicatorService> _logger;

        public IndicatorService(IEpmUnitOfWork<EpmDbContext> uow, ICachePublicService cache, ILogger<IndicatorService> logger)
        {
            _uow = uow;
            _cache = cache;
            _logger = logger;
        }
        #region Command

        public async Task SaveAsync()
        {
            await _uow.SaveChangesAsync();
            await removeCache();
        }
        public async Task<Guid> CreateAsync(string _Code, string _Title, IndicatorType _Type, IndicatorManuality _Manuality, IndicatorPeriod _Period, IndicatorMeasure _Measure, IndicatorDesirability _Desirability, string _LkpForm, string? _Formula, string? _Description, DateTime? _EffectiveFrom, DateTime? _EffectiveTo, bool _IsCurrent)
        {
            var indicator = new IndicatorEntity
            (
                _Code: _Code,
                _Title: _Title,
                _Type: _Type,
                _manuality: _Manuality,
                _period: _Period,
                _measure: _Measure,
                _desirability: _Desirability,
                _lkpForm: _LkpForm,
                _formula: _Formula,
                _EffectiveFrom: _EffectiveFrom,
                _EffectiveTo: _EffectiveTo,
                _IsCurrent: _IsCurrent,
                _description: _Description
            );
            await _uow.Indicators.AddAsync(indicator);
            _logger.LogDebug("Created indicator {IndicatorId}", indicator.Id);
            indicator.AddDomainEvent(new ChangeIndicatorEvent(indicator.Id));

            return indicator.Id;
        }

        public async Task DeleteAsync(Guid id)
        {
            var indicator = await _uow.Indicators.GetByIdAsync(id);
            if (indicator is null)
                throw new KeyNotFoundException($"Indicator '{id}' was not found.");

            await indicator.SoftRemove();
            await _uow.Indicators.UpdateAsync(indicator);
            _logger.LogDebug("Logically deleted indicator {IndicatorId}", id);
            indicator.AddDomainEvent(new ChangeIndicatorEvent(indicator.Id));

        }
        public async Task<bool> UpdateAsync(Guid id, Optional<string> _Code, Optional<string> _Title, Optional<IndicatorType> _Type, Optional<IndicatorManuality> _Manuality, Optional<IndicatorPeriod> _Period, Optional<IndicatorMeasure> _Measure, Optional<IndicatorDesirability> _Desirability, Optional<string> _LkpForm, Optional<string?> _Formula, Optional<string?> _Description, Optional<DateTime?> _EffectiveFrom, Optional<DateTime?> _EffectiveTo, Optional<bool> _IsCurrent)
        {
            var indicator = await _uow.Indicators.GetByIdAsync(id);
            if (indicator is null || indicator.IsRemove)
                throw new KeyNotFoundException($"Indicator '{id}' was not found.");

            bool hasChanges = indicator.ApplyChange(
                _Code,
                _Title,
                _Type,
                _Manuality,
                _Period,
                _Measure,
                _Desirability,
                _LkpForm,
                _Formula,
                _Description,
                _EffectiveFrom,
                _EffectiveTo,
                _IsCurrent
                );

            if (hasChanges)
            {
                indicator.Touch();
                await _uow.Indicators.UpdateAsync(indicator);
                _logger.LogDebug("Updated indicator {IndicatorId}", id);
                indicator.AddDomainEvent(new ChangeIndicatorEvent(indicator.Id));

            }

            return hasChanges;
        }
        

        #endregion
        #region Query

        public async Task<IReadOnlyList<IndicatorDto>> GetListAsync(string? search, int? take, int? skip)
        {
            #region validate

            // 1. اعتبارسنجی ورودی‌ها را قبل از هر کاری انجام دهید
            if (take < 0)
                throw new ArgumentOutOfRangeException(nameof(take), "Take must be zero or greater.");
            if (skip < 0)
                throw new ArgumentOutOfRangeException(nameof(skip), "Skip must be zero or greater.");

            #endregion
            #region cache search

            // 2. ساخت یک شیء ناشناس (Anonymous Object) از پارامترهای ورودی
            // این کار تضمین می‌کند که تمام پارامترهای مؤثر در نتیجه، در کلید لحاظ شوند.
            var cacheKeyPayload = new { search, take, skip };

            // 3. سریالایز کردن شیء به JSON برای ساخت یک رشته منحصربه‌فرد
            // استفاده از JsonSerializer به طور خودکار مقادیر null را نیز مدیریت می‌کند.
            var serializedParams = JsonSerializer.Serialize(cacheKeyPayload);

            // 4. ساخت کلید نهایی با ترکیب یک پیشوند ثابت و پارامترهای سریالایزشده
            // استفاده از پیشوند (مثل "Indicator:List") برای جلوگیری از تداخل با کلیدهای دیگر
            var cacheKey = $"{EpmCacheKeyHelper.epm_Indicator_GetList}:{serializedParams}";

            // 5. تلاش برای خواندن از کش با کلید جدید و منحصربه‌فرد
            var cached = await _cache.GetAsync<IReadOnlyList<IndicatorDto>>(cacheKey);
            if (cached != null)
            {
                _logger.LogDebug("Cache hit for key: {CacheKey}", cacheKey);
                return cached;
            }

            #endregion
            #region search

            // 6. در صورت عدم وجود در کش، کوئری به دیتابیس اجرا می‌شود
            var query = await _uow.IndicatorSpecs.ListBySpecAsync(new IndicatorSearchSpec(search, take, skip));

            var indicators = query
                .Select(indicator => new IndicatorDto
                {
                    Id = indicator.Id,
                    Type = indicator.Type,
                    Code = indicator.Code,
                    Title = indicator.Title,
                    Description = indicator.Description,
                    Desirability = indicator.Desirability,
                    IsCurrent = indicator.IsCurrent,
                    EffectiveFrom = indicator.EffectiveFrom,
                    EffectiveTo = indicator.EffectiveTo,
                    Formula = indicator.Formula,
                    LkpForm = indicator.LkpForm,
                    Manuality = indicator.Manuality,
                    Measure = indicator.Measure,
                    Period = indicator.Period,
                    Permissions = new Core.Shared.Results.RecordPermissions(true,true,null) // فرض بر این است که کاربر مجوزهای ویرایش و حذف را دارد. در صورت نیاز، این بخش باید با منطق واقعی مجوزها جایگزین شود.
                }).ToList();

           
            for (int i = 0; i < indicators.Count; i++)
            {
                var isEven = i % 2 == 0;
                indicators[i].Permissions = new RecordPermissions(
                    CanEdit: !isEven,
                    CanDelete: true,
                    Fields: isEven
                        ? null
                        : new Dictionary<string, bool> { { "code", false } });
            }
            #endregion
            #region cache set

            // 7. ذخیره نتیجه در کش با همان کلید منحصربه‌فرد
            await _cache.SetAsync(cacheKey, indicators, TimeSpan.FromMinutes(30));

            #endregion

            return indicators;
        }
        public async Task<IReadOnlyList<SelectionListDto>> GetSelectionListAsync(string? search)
        {

            #region cache search
            var cacheKeyPayload = new { search };

            var serializedParams = JsonSerializer.Serialize(cacheKeyPayload);

            var cacheKey = $"{EpmCacheKeyHelper.epm_Indicator_GetSelectionList}:{serializedParams}";

            var cached = await _cache.GetAsync<IReadOnlyList<SelectionListDto>>(cacheKey);
            if (cached != null)
            {
                _logger.LogDebug("Cache hit for key: {CacheKey}", cacheKey);
                return cached;
            }

            #endregion
            #region search

            var query = await _uow.IndicatorSpecs.ListBySpecAsync(new IndicatorSearchSpec(search, null, null));

            var entities = query
                .Select(x => new SelectionListDto(x.Id.ToString(), x.Title))
                .ToList();

            #endregion
            #region cache set

            // 7. ذخیره نتیجه در کش با همان کلید منحصربه‌فرد
            await _cache.SetAsync(cacheKey, entities, TimeSpan.FromMinutes(30));

            #endregion
            return entities;
        }

        #endregion

        #region Helper
        private async Task removeCache()
        {

            await _cache.RemoveByPatternAsync($"{EpmCacheKeyHelper.epm_Indicator}:*");
        }

        
        #endregion
    }

}
