using Core.Shared.Results;
using EPM.Application.Abstractions;
using EPM.Application.Abstractions.Indicators;
using EPM.Application.DTOs.Indicators;
using EPM.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Handlers;

namespace EPM.Application.Queries.Indicators;

public record GetIndicatorsListQuery(
    string? SearchText = null,
    IndicatorType? Type = null,
    DateTime? EffectiveFrom = null,
    int? Take = null,
    int? Skip = null,
    string? SortBy = null,
    string? SortDirection = null)
    : IRequest<Result<PagedResult<IndicatorDto>>>, IFlatListQuery
{
    public GetIndicatorsListQuery() : this(null, null, null, null, null, null, null) { }

    string? IFlatListQuery.Search => SearchText;
    int? IFlatListQuery.Take => Take;
    int? IFlatListQuery.Skip => Skip;
    string? IFlatListQuery.SortBy => SortBy;
    string? IFlatListQuery.SortDirection => SortDirection;
}

public class GetIndicatorsListQueryHandler : GetListQueryHandler<GetIndicatorsListQuery, IndicatorDto>
{
    private readonly IIndicatorService _service;

    public GetIndicatorsListQueryHandler(
        IIndicatorService service,
        ILogger<GetIndicatorsListQueryHandler> logger) : base(logger)
    {
        _service = service;
    }

    protected override Task<PagedResult<IndicatorDto>> ExecuteAsync(
        GetIndicatorsListQuery request, CancellationToken ct)
        => _service.GetListAsync(request, ct);
}