using Core.Shared.Results;
using EPM.Application.Abstractions.Indicator;
using EPM.Application.DTOs.Indicator;
using EPM.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace EPM.Application.Queries.Indicator
{
    public record GetIndicatorsListQuery(
        string? SearchText = null,
        IndicatorType? Type = null,
        DateTime? EffectiveFrom = null,
        int? Take = null,
        int? Skip = null,
        string? SortBy = null,
        string? SortDirection = null // "asc" | "desc"
    ) : IRequest<Result<PagedResult<IndicatorDto>>>;

    public class GetIndicatorsListQueryHandler
        : IRequestHandler<GetIndicatorsListQuery, Result<PagedResult<IndicatorDto>>>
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

        public async Task<Result<PagedResult<IndicatorDto>>> Handle(
            GetIndicatorsListQuery request,
            CancellationToken cancellationToken)
        {
            try
            {
                _logger.LogDebug("Getting Indicator List");
                var result = await _service.GetListAsync(request.SearchText, request.Type , request.EffectiveFrom, request.Take, request.Skip, request.SortBy, request.SortDirection);
                return Result<PagedResult<IndicatorDto>>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to get Indicator List");
                return Result<PagedResult<IndicatorDto>>.Fail(ex.Message);
            }
        }
    }
}