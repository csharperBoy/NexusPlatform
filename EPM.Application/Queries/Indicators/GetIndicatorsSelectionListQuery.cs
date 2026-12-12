using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.Abstractions.Indicators;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Handlers;

namespace EPM.Application.Queries.Indicators;

public record GetIndicatorsSelectionListQuery(string? searchText = null)
    : IRequest<Result<IList<SelectionListDto>>>
{
    public GetIndicatorsSelectionListQuery() : this((string?)null) { }
}

public class GetIndicatorsSelectionListQueryHandler
    : GetSelectionListQueryHandler<GetIndicatorsSelectionListQuery, SelectionListDto>
{
    private readonly IIndicatorService _service;

    public GetIndicatorsSelectionListQueryHandler(
        IIndicatorService service,
        ILogger<GetIndicatorsSelectionListQueryHandler> logger) : base(logger)
    {
        _service = service;
    }

    protected override Task<IReadOnlyList<SelectionListDto>> ExecuteAsync(
        GetIndicatorsSelectionListQuery request, CancellationToken ct)
        => _service.GetSelectionListAsync(request.searchText, ct);
}