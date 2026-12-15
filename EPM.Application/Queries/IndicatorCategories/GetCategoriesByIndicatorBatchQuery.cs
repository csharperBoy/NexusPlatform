using EPM.Application.Abstractions.IndicatorCategories;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Handlers;
using Template.Application.Common.Queries;

namespace EPM.Application.Queries.IndicatorCategories;

public record GetCategoriesByIndicatorBatchQuery : GetRightsBatchQuery<Guid, Guid>
{
    public override IReadOnlyList<Guid> LeftIds { get; init; } = Array.Empty<Guid>();

    public GetCategoriesByIndicatorBatchQuery() { }
    public GetCategoriesByIndicatorBatchQuery(IReadOnlyList<Guid> leftIds)
    {
        LeftIds = leftIds;
    }
}

public class GetCategoriesByIndicatorBatchQueryHandler
    : GetRightsBatchQueryHandler<GetCategoriesByIndicatorBatchQuery, Indicator, Category, Guid, Guid>
{
    public GetCategoriesByIndicatorBatchQueryHandler(
        IIndicatorCategoryService service,
        ILogger<GetCategoriesByIndicatorBatchQueryHandler> logger) : base(service, logger) { }
}