using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.Abstractions.Categories;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Handlers;

namespace EPM.Application.Queries.Categories;

public record GetCategoriesSelectionListQuery(string? searchText = null)
    : IRequest<Result<IList<SelectionListDto>>>
{
    public GetCategoriesSelectionListQuery() : this((string?)null) { }
}

public class GetCategoriesSelectionListQueryHandler
    : GetSelectionListQueryHandler<GetCategoriesSelectionListQuery, SelectionListDto>
{
    private readonly ICategoryService _service;

    public GetCategoriesSelectionListQueryHandler(
        ICategoryService service,
        ILogger<GetCategoriesSelectionListQueryHandler> logger) : base(logger)
    {
        _service = service;
    }

    protected override Task<IReadOnlyList<SelectionListDto>> ExecuteAsync(
        GetCategoriesSelectionListQuery request, CancellationToken ct)
        => _service.GetSelectionListAsync(request.searchText, ct);
}