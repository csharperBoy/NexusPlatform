using Core.Shared.Results;
using EPM.Application.Abstractions;
using EPM.Application.Abstractions.Categories;
using EPM.Application.DTOs.Categories;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Handlers;

namespace EPM.Application.Queries.Categories;

public record GetCategoryListQuery(string? searchText = null, int? take = null, int? skip = null)
    : IRequest<Result<PagedResult<CategoryDto>>>, IFlatListQuery
{
    public GetCategoryListQuery() : this(null, null, null) { }

    string? IFlatListQuery.Search => searchText;
    int? IFlatListQuery.Take => take;
    int? IFlatListQuery.Skip => skip;
    string? IFlatListQuery.SortBy => null;
    string? IFlatListQuery.SortDirection => null;
}

public class GetCategoryListQueryHandler : GetListQueryHandler<GetCategoryListQuery, CategoryDto>
{
    private readonly ICategoryService _service;

    public GetCategoryListQueryHandler(
        ICategoryService service,
        ILogger<GetCategoryListQueryHandler> logger) : base(logger)
    {
        _service = service;
    }

    protected override Task<PagedResult<CategoryDto>> ExecuteAsync(
        GetCategoryListQuery request, CancellationToken ct)
        => _service.GetListAsync(request, ct);
}