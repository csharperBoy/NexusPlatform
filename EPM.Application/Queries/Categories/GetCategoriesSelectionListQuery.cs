using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.Abstractions.Categories;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Handlers;

namespace EPM.Application.Queries.Categories;

public record GetCategoriesSelectionListQuery(string? searchText = null)
    : IRequest<Result<IList<TreeSelectionListDto>>>
{
    public GetCategoriesSelectionListQuery() : this((string?)null) { }
}

public class GetCategoriesSelectionListQueryHandler
    : GetSelectionListQueryHandler<GetCategoriesSelectionListQuery, TreeSelectionListDto>
{
    private readonly ICategoryService _service;

    public GetCategoriesSelectionListQueryHandler(
        ICategoryService service,
        ILogger<GetCategoriesSelectionListQueryHandler> logger) : base(logger)
    {
        _service = service;
    }

    protected override Task<IReadOnlyList<TreeSelectionListDto>> ExecuteAsync(
        GetCategoriesSelectionListQuery request, CancellationToken ct)
        => _service.GetTreeSelectionListAsync(request.searchText, ct);
}