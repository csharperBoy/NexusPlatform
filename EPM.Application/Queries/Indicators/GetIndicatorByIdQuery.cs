using EPM.Application.Abstractions.Indicators;
using EPM.Application.DTOs.Indicators;
using Template.Application.Common.Handlers;
using Template.Application.Common.Queries;

namespace EPM.Application.Queries.Indicators;

public record GetIndicatorByIdQuery(Guid Id) : GetSingleQuery<IndicatorDto, Guid>(Id);

public class GetIndicatorByIdQueryHandler : GetSingleQueryHandler<GetIndicatorByIdQuery, IndicatorDto>
{
    private readonly IIndicatorService _service;

    public GetIndicatorByIdQueryHandler(IIndicatorService service) => _service = service;

    protected override Task<IndicatorDto?> ExecuteAsync(GetIndicatorByIdQuery request, CancellationToken ct)
        => _service.GetSingleAsync(request.Id, ct);
}