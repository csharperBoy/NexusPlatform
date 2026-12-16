using Core.Shared.Results;
using EPM.Application.Abstractions.IndicatorCategories;
using EPM.Domain.Entities;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Handlers;
using Template.Application.Common.Queries;

namespace EPM.Application.Queries.IndicatorCategories;

public record GetIndicatorsByCategoryBatchQuery  : GetLeftsBatchQuery<Guid, Guid>
{
    public override IReadOnlyList<Guid> RightIds { get; init; } = Array.Empty<Guid>();

    public GetIndicatorsByCategoryBatchQuery() { }
    public GetIndicatorsByCategoryBatchQuery(IReadOnlyList<Guid> rightIds) => RightIds = rightIds;
}

public class GetIndicatorsByCategoryBatchQueryHandler
    : GetLeftsBatchQueryHandler<GetIndicatorsByCategoryBatchQuery, Indicator, Category, Guid, Guid>
{
    public GetIndicatorsByCategoryBatchQueryHandler(
        IIndicatorCategoryService service,
        ILogger<GetIndicatorsByCategoryBatchQueryHandler> logger) : base(service, logger) { }
}