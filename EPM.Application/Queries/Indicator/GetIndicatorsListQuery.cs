using Core.Shared.Results;
using EPM.Application.DTOs.Indicator;
using EPM.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Handlers;

namespace EPM.Application.Queries.Indicator;

public record GetIndicatorsListQuery(
    string? SearchText = null,
    IndicatorType? Type = null,
    DateTime? EffectiveFrom = null,
    int? Take = null,
    int? Skip = null,
    string? SortBy = null,
    string? SortDirection = null
) : IRequest<Result<PagedResult<IndicatorDto>>>;

public class GetIndicatorsListQueryHandler : GetListQueryHandler<GetIndicatorsListQuery, IndicatorDto>
{
    private readonly EPM.Application.Abstractions.Indicator.IIndicatorQueryService _service;

    public GetIndicatorsListQueryHandler(
        EPM.Application.Abstractions.Indicator.IIndicatorQueryService service,
        ILogger<GetIndicatorsListQueryHandler> logger) : base(logger)
    {
        _service = service;
    }

    protected override Task<PagedResult<IndicatorDto>> ExecuteAsync(
        GetIndicatorsListQuery request, CancellationToken ct)
        => _service.GetListWithFiltersAsync(
            request.SearchText, request.Type, request.EffectiveFrom,
            request.Take, request.Skip, request.SortBy, request.SortDirection, ct);
}