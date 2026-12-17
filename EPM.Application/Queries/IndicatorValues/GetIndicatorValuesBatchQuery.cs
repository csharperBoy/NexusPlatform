using Core.Shared.Results;
using EPM.Application.Abstractions.IndicatorValues;
using EPM.Application.DTOs.Indicators;
using EPM.Domain.Entities;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Handlers;
using Template.Application.Common.Queries;

namespace EPM.Application.Queries.IndicatorValues;

public record GetIndicatorValuesBatchQuery : GetMasterDetailBatchQuery<Guid, IndicatorValueDto>
{
    public override IReadOnlyList<Guid> MasterIds { get; init; } = Array.Empty<Guid>();

    public GetIndicatorValuesBatchQuery() { }
    public GetIndicatorValuesBatchQuery(IReadOnlyList<Guid> masterIds) => MasterIds = masterIds;
}

public class GetIndicatorValuesBatchQueryHandler
    : GetMasterDetailBatchQueryHandler<GetIndicatorValuesBatchQuery, IndicatorValue, IndicatorValueDto, Guid>
{
    public GetIndicatorValuesBatchQueryHandler(
        IIndicatorValueService service,
        ILogger<GetIndicatorValuesBatchQueryHandler> logger) : base(service, logger) { }
}