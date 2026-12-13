using Core.Application.Abstractions;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.Abstractions.Indicators;
using EPM.Application.Commands.Indicators;
using EPM.Application.DTOs.Indicators;
using EPM.Application.Events.Indicators;
using EPM.Application.Helper;
using EPM.Application.Queries.Indicators;
using EPM.Application.Specifications.Indicator;
using EPM.Domain.Entities;
using EPM.Domain.Enums;
using EPM.Infrastructure.Data;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Services;

namespace EPM.Infrastructure.Services.Indicators;


public class IndicatorService
    : FlatEntityServiceBase<EpmDbContext, Indicator, IndicatorDto, Guid, CreateIndicatorCommand, UpdateIndicatorCommand>,
      IIndicatorService            
{
    public IndicatorService(
        IRepository<EpmDbContext, Indicator, Guid> repository,
        IUnitOfWork<EpmDbContext> unitOfWork,
        ISpecificationRepository<Indicator, Guid> specs,
        ICachePublicService cache,
        ILogger<IndicatorService> logger)
        : base(repository, unitOfWork, specs, cache, logger) { }

    protected override string CacheKeyPrefix => EpmCacheKeyHelper.epm_Indicator;

    protected override Indicator CreateEntity(CreateIndicatorCommand cmd)
        => new Indicator(
            _Code: cmd.Code,
            _Title: cmd.Title,
            _Type: cmd.Type,
            _manuality: cmd.Manuality,
            _period: cmd.Period,
            _measure: cmd.Measure,
            _desirability: cmd.Desirability,
            _lkpForm: cmd.LkpForm,
            _formula: cmd.Formula,
            _description: cmd.Description,
            _EffectiveFrom: cmd.EffectiveFrom,
            _EffectiveTo: cmd.EffectiveTo,
            _IsCurrent: cmd.IsCurrent);

    protected override bool ApplyChanges(Indicator entity, UpdateIndicatorCommand cmd)
        => entity.ApplyChange(
            cmd.Code, cmd.Title, cmd.Type, cmd.Manuality, cmd.Period,
            cmd.Measure, cmd.Desirability, cmd.LkpForm, cmd.Formula,
            cmd.Description, cmd.EffectiveFrom, cmd.EffectiveTo, cmd.IsCurrent);

    protected override void RaiseChangeEvent(Indicator entity)
        => entity.AddDomainEvent(new ChangeIndicatorEvent(entity.Id));

    protected override IndicatorDto MapToDto(Indicator entity) => new()
    {
        Id = entity.Id,
        Type = entity.Type,
        Code = entity.Code,
        Title = entity.Title,
        Description = entity.Description,
        Desirability = entity.Desirability,
        IsCurrent = entity.IsCurrent,
        EffectiveFrom = entity.EffectiveFrom,
        EffectiveTo = entity.EffectiveTo,
        Formula = entity.Formula,
        LkpForm = entity.LkpForm,
        Manuality = entity.Manuality,
        Measure = entity.Measure,
        Period = entity.Period,
        Permissions = new RecordPermissions(true, true, null)
    };

    protected override SelectionListDto MapToSelection(Indicator entity)
        => new(entity.Id.ToString(), entity.Title ?? string.Empty);

    protected override Core.Domain.Specifications.ISpecification<Indicator> CreateSearchSpec(IFlatListQuery query)
    {
        if (query is EPM.Application.Queries.Indicators.GetIndicatorsListQuery ind)
            return new IndicatorSearchSpec(
                ind.SearchText, ind.Type, ind.EffectiveFrom,
                ind.Take, ind.Skip, ind.SortBy, ind.SortDirection);

        return new IndicatorSearchSpec(query.Search, null, null, query.Take, query.Skip, query.SortBy, query.SortDirection);
    }

    protected override object BuildCachePayload(IFlatListQuery query)
    {
        if (query is EPM.Application.Queries.Indicators.GetIndicatorsListQuery ind)
        {
            return new
            {
                ind.SearchText,
                ind.Type,
                ind.EffectiveFrom,
                ind.Take,
                ind.Skip,
                ind.SortBy,
                ind.SortDirection
            };
        }

        // fallback برای queryهای دیگر (مثل SimpleFlatListQuery که GetSelectionListAsync می‌سازد)
        return base.BuildCachePayload(query);
    }
}