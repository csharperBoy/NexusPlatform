using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.Abstractions.Indicator;
using MediatR;
using Microsoft.Extensions.Logging;

namespace EPM.Application.Queries.Indicator
{
    public record GetIndicatorsSelectionListQuery(string? searchText = null)
        : IRequest<Result<IList<SelectionListDto>>>;

    public class GetIndicatorsSelectionListQueryHandler
        : IRequestHandler<GetIndicatorsSelectionListQuery, Result<IList<SelectionListDto>>>
    {
        private readonly IIndicatorQueryService _service;
        private readonly ILogger<GetIndicatorsSelectionListQueryHandler> _logger;

        public GetIndicatorsSelectionListQueryHandler(
            IIndicatorQueryService service,
            ILogger<GetIndicatorsSelectionListQueryHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<Result<IList<SelectionListDto>>> Handle(
            GetIndicatorsSelectionListQuery request,
            CancellationToken cancellationToken)
        {
            try
            {
                IReadOnlyList<SelectionListDto> entities = await _service.GetSelectionListAsync(request.searchText);


                return Result<IList<SelectionListDto>>.Ok(entities.ToList());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to get Indicator Selection List");
                return Result<IList<SelectionListDto>>.Fail(ex.Message);
            }
        }
    }
}