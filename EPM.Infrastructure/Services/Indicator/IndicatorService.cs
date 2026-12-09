using Core.Application.Abstractions.Caching.PublicService;
using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.Abstractions;
using EPM.Application.Abstractions.Indicator;
using EPM.Application.Commands.Indicator;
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

        
        public async Task<Guid> CreateAsync(CreateIndicatorCommand command)
        {
            var indicator = new IndicatorEntity
            (
                _Code: command.Code,
                _Title: command.Title,
                _Type: command.Type,
                _manuality: command.Manuality,
                _period: command.Period,
                _measure: command.Measure,
                _desirability: command.Desirability,
                _lkpForm: command.LkpForm ?? "",
                _formula: command.Formula,
                _EffectiveFrom: command.EffectiveFrom,
                _EffectiveTo: command.EffectiveTo,
                _IsCurrent: command.IsCurrent,
                _description: command.Description
            );
            await _uow.Indicators.AddAsync(indicator);
            _logger.LogDebug("Created indicator {IndicatorId}", indicator.Id);
            indicator.AddDomainEvent(new ChangeIndicatorEvent(indicator.Id));

            return indicator.Id;
        }

        public async Task<bool> UpdateAsync(UpdateIndicatorCommand command)
        {
            var entity = await _uow.Indicators.GetByIdAsync(command.Id);
            if (entity is null || entity.IsRemove)
                throw new KeyNotFoundException($"Indicator '{command.Id}' was not found.");

            bool hasChanges = entity.ApplyChange(
                command.Code,
                command.Title,
                command.Type,
                command.Manuality,
                command.Period,
                command.Measure,
                command.Desirability,
                command.LkpForm,
                command.Formula,
                command.Description,
                command.EffectiveFrom,
                command.EffectiveTo,
                command.IsCurrent
                );

            if (hasChanges)
            {
                entity.Touch();
                await _uow.Indicators.UpdateAsync(entity);
                _logger.LogDebug("Updated indicator {IndicatorId}", command.Id);
                entity.AddDomainEvent(new ChangeIndicatorEvent(entity.Id));

            }

            return hasChanges;
        }
        public async Task DeleteAsync(DeleteIndicatorCommand command)
        {
            var entity = await _uow.Indicators.GetByIdAsync(command.Id);
            if (entity is null)
                throw new KeyNotFoundException($"Indicator '{command.Id}' was not found.");

            await entity.SoftRemove();
            await _uow.Indicators.UpdateAsync(entity);
            _logger.LogDebug("Logically deleted indicator {IndicatorId}", command.Id);
            entity.AddDomainEvent(new ChangeIndicatorEvent(entity.Id));

        }
        public async Task SaveAsync()
        {
            await _uow.SaveChangesAsync();
            await removeCache();
        }

        #endregion
        #region Query

        public async Task<PagedResult<IndicatorDto>> GetListAsync(string? search, IndicatorType? type = null, DateTime? effectiveFrom = null, int? take = null, int? skip = null, string? sortBy = null, string? sortDirection = null)
        {
            #region validate
            if (take < 0)
                throw new ArgumentOutOfRangeException(nameof(take), "Take must be zero or greater.");
            if (skip < 0)
                throw new ArgumentOutOfRangeException(nameof(skip), "Skip must be zero or greater.");
            #endregion

            #region cache search
            var cacheKeyPayload = new { search,type,effectiveFrom, take, skip ,sortBy,sortDirection};
            var serializedParams = JsonSerializer.Serialize(cacheKeyPayload);
            var cacheKey = $"{EpmCacheKeyHelper.epm_Indicator_GetList}:{serializedParams}";

            var cached = await _cache.GetAsync<PagedResult<IndicatorDto>>(cacheKey);
            if (cached != null)
            {
                _logger.LogDebug("Cache hit for key: {CacheKey}", cacheKey);
                return cached;
            }
            #endregion

            #region search
            // ─── items با pagination ───
            var (entities, total) = await _uow.IndicatorSpecs.FindBySpecAsync(
              new IndicatorSearchSpec(search,type , effectiveFrom, take, skip, sortBy, sortDirection));

            var items = entities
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
                    Permissions = new RecordPermissions(true, true, null),
                })
                .ToList();

                       
            #endregion

            #region cache set
            var result = new PagedResult<IndicatorDto>(items, total);
            await _cache.SetAsync(cacheKey, result, TimeSpan.FromMinutes(30));
            #endregion

            return result;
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

            var query = await _uow.IndicatorSpecs.ListBySpecAsync(new IndicatorSearchSpec(search));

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
