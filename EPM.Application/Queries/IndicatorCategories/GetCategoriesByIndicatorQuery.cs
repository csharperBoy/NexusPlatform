using EPM.Application.Abstractions.IndicatorCategories;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Handlers;
using Template.Application.Common.Queries;

namespace EPM.Application.Queries.IndicatorCategories;

public record GetCategoriesByIndicatorQuery : GetRightsByLeftQuery<Guid>
{
    public override Guid LeftId { get; init; }

    public GetCategoriesByIndicatorQuery() { }
    public GetCategoriesByIndicatorQuery(Guid indicatorId) { LeftId = indicatorId; }
}

public class GetCategoriesByIndicatorQueryHandler
    : GetRightsByLeftQueryHandler<GetCategoriesByIndicatorQuery, Indicator, Category, Guid, Guid>
{
    public GetCategoriesByIndicatorQueryHandler(
        IIndicatorCategoryService service,
        ILogger<GetCategoriesByIndicatorQueryHandler> logger) : base(service, logger) { }
}