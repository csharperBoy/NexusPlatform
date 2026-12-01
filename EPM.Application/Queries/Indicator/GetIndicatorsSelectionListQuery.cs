using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.Abstractions.Indicator;
using MediatR;
using Microsoft.Extensions.Logging;
using EPM.Domain.Entities;
using EPM.Application.DTOs.Indicator;
using EPM.Application.Abstractions.Indicator;
namespace EPM.Application.Queries.Indicator
{
    public record GetIndicatorsSelectionListQuery(string? searchText = null)
        : IRequest<Result<IList<TreeSelectionListDto>>>;

    public class GetIndicatorsSelectionListQueryHandler
        : IRequestHandler<GetIndicatorsSelectionListQuery, Result<IList<TreeSelectionListDto>>>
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

        public async Task<Result<IList<TreeSelectionListDto>>> Handle(
            GetIndicatorsSelectionListQuery request,
            CancellationToken cancellationToken)
        {
            try
            {
                IReadOnlyList<TreeSelectionListDto> entities = await _service.GetSelectionListAsync(request.searchText);


                return Result<IList<TreeSelectionListDto>>.Ok(entities.ToList());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to get Indicator Selection List");
                return Result<IList<TreeSelectionListDto>>.Fail(ex.Message);
            }
        }
    }
}