using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.DTOs.Indicators;
using EPM.Domain.Entities;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Handlers;

namespace EPM.Application.Queries.Indicators;

public record GetIndicatorsSelectionListQuery(string? searchText = null)
    : IRequest<Result<IList<SelectionListDto>>>;

public class GetIndicatorsSelectionListQueryHandler
    : GetSelectionListQueryHandler<GetIndicatorsSelectionListQuery, SelectionListDto>
{
    private readonly IFlatQueryService<Indicator, IndicatorDto, Guid> _service;

    public GetIndicatorsSelectionListQueryHandler(
        IFlatQueryService<Indicator, IndicatorDto, Guid> service,
        ILogger<GetIndicatorsSelectionListQueryHandler> logger) : base(logger)
    {
        _service = service;
    }

    protected override Task<IReadOnlyList<SelectionListDto>> ExecuteAsync(
        GetIndicatorsSelectionListQuery request, CancellationToken ct)
        => _service.GetSelectionListAsync(request.searchText, ct);
}