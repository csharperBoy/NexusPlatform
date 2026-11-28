using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.Abstractions.Category;
using MediatR;
using Microsoft.Extensions.Logging;
using EPM.Domain.Entities;
using EPM.Application.DTOs.Category;
namespace EPM.Application.Queries.Category
{
    public record GetCategoriesSelectionListQuery(string? searchText = null)
        : IRequest<Result<IList<TreeSelectionListDto>>>;

    public class GetCategorysSelectionListQueryHandler
        : IRequestHandler<GetCategoriesSelectionListQuery, Result<IList<TreeSelectionListDto>>>
    {
        private readonly ICategoryQueryService _service;
        private readonly ILogger<GetCategorysSelectionListQueryHandler> _logger;

        public GetCategorysSelectionListQueryHandler(
            ICategoryQueryService service,
            ILogger<GetCategorysSelectionListQueryHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<Result<IList<TreeSelectionListDto>>> Handle(
            GetCategoriesSelectionListQuery request,
            CancellationToken cancellationToken)
        {
            try
            {
                IReadOnlyList<TreeSelectionListDto> entities = await _service.GetSelectionListAsync(request.searchText);


                return Result<IList<TreeSelectionListDto>>.Ok(entities.ToList());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to get Category Selection List");
                return Result<IList<TreeSelectionListDto>>.Fail(ex.Message);
            }
        }
    }
}