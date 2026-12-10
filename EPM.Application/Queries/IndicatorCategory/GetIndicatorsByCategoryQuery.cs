using EPM.Application.Common.Handlers;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Handlers;
using Template.Application.Common.Queries;

namespace EPM.Application.Queries.IndicatorCategory;

public record GetIndicatorsByCategoryQuery(Guid CategoryId)
    : GetLeftsByRightQuery<Guid>(CategoryId);

public class GetIndicatorsByCategoryQueryHandler
    : GetLeftsByRightQueryHandler<GetIndicatorsByCategoryQuery, Indicator, Category, Guid>
{
    public GetIndicatorsByCategoryQueryHandler(
        IAssociationQueryService<Indicator, Category, Guid> service,
        ILogger<GetIndicatorsByCategoryQueryHandler> logger) : base(service, logger) { }
}