using Core.Shared.Results;
using EPM.Application.Abstractions.IndicatorValues;
using EPM.Application.DTOs.Indicators;
using EPM.Domain.Entities;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Handlers;

namespace EPM.Application.Queries.IndicatorValues;

public record GetIndicatorValuesListQuery(Guid MasterId = default, int? take = null, int? skip = null)
    : IRequest<Result<PagedResult<IndicatorValueDto>>>, IHasMasterId<Guid>
{
    public GetIndicatorValuesListQuery() : this(default, null, null) { }

    public IHasMasterId<Guid> WithMasterId(Guid masterId) => this with { MasterId = masterId };
}

public class GetIndicatorValuesListQueryHandler
    : GetMasterDetailsQueryHandler<GetIndicatorValuesListQuery, IndicatorValue, IndicatorValueDto, Guid>
{
    public GetIndicatorValuesListQueryHandler(
        IIndicatorValueService service,
        ILogger<GetIndicatorValuesListQueryHandler> logger) : base(service, logger) { }

    protected override Task<PagedResult<IndicatorValueDto>> ExecuteAsync(
        GetIndicatorValuesListQuery request, CancellationToken ct)
        => Service.GetDetailsAsync(request.MasterId, request.take, request.skip, ct);
}