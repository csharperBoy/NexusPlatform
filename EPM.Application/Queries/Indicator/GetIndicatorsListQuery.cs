
using Core.Shared.Results;
using EPM.Application.Abstractions.Indicator;
using EPM.Application.Abstractions.Indicator;
using EPM.Application.DTOs.Indicator;
using EPM.Application.DTOs.Indicator;
using MediatR;
using Microsoft.Extensions.Logging;

namespace EPM.Application.Queries.Indicator
{
    public record GetIndicatorsListQuery(string? searchText = null,
        int? take = null, int? skip = null
        )
        : IRequest<Result<IReadOnlyList<IndicatorDto>>>;

    public class GetIndicatorsListQueryHandler
        : IRequestHandler<GetIndicatorsListQuery, Result<IReadOnlyList<IndicatorDto>>>
    {
        private readonly IIndicatorQueryService _service;
        private readonly ILogger<GetIndicatorsListQueryHandler> _logger;

        public GetIndicatorsListQueryHandler(
            IIndicatorQueryService service,
            ILogger<GetIndicatorsListQueryHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<Result<IReadOnlyList<IndicatorDto>>> Handle(
            GetIndicatorsListQuery request,
            CancellationToken cancellationToken)
        {
            try
            {
                _logger.LogDebug("Getting Trader Indicator List");

                IReadOnlyList<IndicatorDto> entities = await _service.GetListAsync(request.searchText, request.take, request.skip);
                return Result<IReadOnlyList<IndicatorDto>>.Ok(entities);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to get Trader Indicator List");
                return Result<IReadOnlyList<IndicatorDto>>.Fail(ex.Message);
            }
        }
    }
}