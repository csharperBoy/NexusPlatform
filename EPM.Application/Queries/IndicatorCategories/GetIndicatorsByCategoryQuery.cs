using EPM.Application.Abstractions.IndicatorCategories;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Handlers;
using Template.Application.Common.Queries;

namespace EPM.Application.Queries.IndicatorCategories;

public record GetIndicatorsByCategoryQuery(Guid CategoryId)
    : GetLeftsByRightQuery<Guid>(CategoryId);

public class GetIndicatorsByCategoryQueryHandler
    : GetLeftsByRightQueryHandler<GetIndicatorsByCategoryQuery, Indicator, Category, Guid, Guid>
{
    public GetIndicatorsByCategoryQueryHandler(
        IIndicatorCategoryService service,
        ILogger<GetIndicatorsByCategoryQueryHandler> logger) : base(service, logger) { }
}