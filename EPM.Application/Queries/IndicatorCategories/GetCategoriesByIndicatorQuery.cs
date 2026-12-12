using EPM.Application.Abstractions.IndicatorCategories;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Handlers;
using Template.Application.Common.Queries;

namespace EPM.Application.Queries.IndicatorCategories;

public record GetCategoriesByIndicatorQuery(Guid IndicatorId)
    : GetRightsByLeftQuery<Guid>(IndicatorId);

public class GetCategoriesByIndicatorQueryHandler
    : GetRightsByLeftQueryHandler<GetCategoriesByIndicatorQuery, Indicator, Category, Guid, Guid>
{
    public GetCategoriesByIndicatorQueryHandler(
        IIndicatorCategoryService service,
        ILogger<GetCategoriesByIndicatorQueryHandler> logger) : base(service, logger) { }
}