using Core.Application.Abstractions;
using Core.Application.Abstractions.Events;
using Core.Infrastructure.Repositories;
using EPM.Application.Abstractions;
using EPM.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace EPM.Infrastructure.Data;

public class EpmUnitOfWork : EfUnitOfWork<EpmDbContext>, IEpmUnitOfWork<EpmDbContext>
{
    public EpmUnitOfWork(
        IRepository<EpmDbContext, Category, Guid> categories,
        IRepository<EpmDbContext, Indicator, Guid> indicators,
        IRepository<EpmDbContext, IndicatorCategory, Guid> indicatorCategories,
        IRepository<EpmDbContext, IndicatorValue, Guid> indicatorValues,
        IRepository<EpmDbContext, ClaimUserOnIndicator, Guid> claimUserOnIndicators,
        IRepository<EpmDbContext, MapItem, Guid> mapItems,

        ISpecificationRepository<Category, Guid> categorySpecs,
        ISpecificationRepository<Indicator, Guid> indicatorSpecs,
        ISpecificationRepository<IndicatorCategory, Guid> indicatorCategorySpecs,
        ISpecificationRepository<IndicatorValue, Guid> indicatorValueSpecs,
        ISpecificationRepository<ClaimUserOnIndicator, Guid> claimUserOnIndicatorSpecs,
        ISpecificationRepository<MapItem, Guid> mapItemSpecs,
        EpmDbContext dbContext,
        IOutboxService<EpmDbContext> outboxService,
        ILogger<EfUnitOfWork<EpmDbContext>> logger)
        : base(dbContext, outboxService, logger)
    {
        Categories = categories;
        Indicators = indicators;
        IndicatorCategories = indicatorCategories;
        IndicatorValues = indicatorValues;
        ClaimUserOnIndicators = claimUserOnIndicators;
        MapItems = mapItems;

        CategorySpecs = categorySpecs;
        IndicatorSpecs = indicatorSpecs;
        IndicatorCategorySpecs = indicatorCategorySpecs;
        IndicatorValueSpecs = indicatorValueSpecs;
        ClaimUserOnIndicatorSpecs = claimUserOnIndicatorSpecs;
        MapItemSpecs = mapItemSpecs;
    }
    public IRepository<EpmDbContext, Category, Guid> Categories { get; }
    public IRepository<EpmDbContext, Indicator, Guid> Indicators { get; }
    public IRepository<EpmDbContext, IndicatorCategory, Guid> IndicatorCategories { get; }
    public IRepository<EpmDbContext, IndicatorValue, Guid> IndicatorValues { get; }
    public IRepository<EpmDbContext, ClaimUserOnIndicator, Guid> ClaimUserOnIndicators { get; }
    public IRepository<EpmDbContext, MapItem, Guid> MapItems { get; }



    public ISpecificationRepository<Category, Guid> CategorySpecs { get; }
    public ISpecificationRepository<Indicator, Guid> IndicatorSpecs { get; }
    public ISpecificationRepository<IndicatorCategory, Guid> IndicatorCategorySpecs { get; }
    public ISpecificationRepository<IndicatorValue, Guid> IndicatorValueSpecs { get; }
    public ISpecificationRepository<ClaimUserOnIndicator, Guid> ClaimUserOnIndicatorSpecs { get; }
    public ISpecificationRepository<MapItem, Guid> MapItemSpecs { get; }


}