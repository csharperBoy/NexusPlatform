
using Core.Shared.Results;
using EPM.Application.Abstractions.Category;
using EPM.Application.DTOs.Category;
using MediatR;
using Microsoft.Extensions.Logging;

namespace EPM.Application.Queries.Category
{
    public record GetCategoryListQuery(string? searchText = null,
        int? take = null, int? skip = null
        )
        : IRequest<Result<PagedResult<CategoryDto>>>;

    public class GetCategoryListQueryHandler
        : IRequestHandler<GetCategoryListQuery, Result<PagedResult<CategoryDto>>>
    {
        private readonly ICategoryQueryService _service;
        private readonly ILogger<GetCategoryListQueryHandler> _logger;

        public GetCategoryListQueryHandler(
            ICategoryQueryService service,
            ILogger<GetCategoryListQueryHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<Result<PagedResult<CategoryDto>>> Handle(
            GetCategoryListQuery request,
            CancellationToken cancellationToken)
        {
            try
            {
                _logger.LogDebug("Getting Trader Category List");

                var result = await _service.GetListAsync(request.searchText, request.take, request.skip);
                return Result<PagedResult<CategoryDto>>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to get Trader Category List");
                return Result<PagedResult<CategoryDto>>.Fail(ex.Message);
            }
        }
    }
}