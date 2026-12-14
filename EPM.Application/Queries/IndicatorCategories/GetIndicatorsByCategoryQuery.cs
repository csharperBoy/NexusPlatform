using EPM.Application.Abstractions.IndicatorCategories;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Handlers;
using Template.Application.Common.Queries;

namespace EPM.Application.Queries.IndicatorCategories;

public record GetIndicatorsByCategoryQuery : GetLeftsByRightQuery<Guid>
{
    public override Guid RightId { get; init; }

    public GetIndicatorsByCategoryQuery() { }
    public GetIndicatorsByCategoryQuery(Guid categoryId) { RightId = categoryId; }
}

public class GetIndicatorsByCategoryQueryHandler
    : GetLeftsByRightQueryHandler<GetIndicatorsByCategoryQuery, Indicator, Category, Guid, Guid>
{
    public GetIndicatorsByCategoryQueryHandler(
        IIndicatorCategoryService service,
        ILogger<GetIndicatorsByCategoryQueryHandler> logger) : base(service, logger) { }
}