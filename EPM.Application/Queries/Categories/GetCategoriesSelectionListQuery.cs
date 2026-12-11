using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.DTOs.Categories;
using EPM.Domain.Entities;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Handlers;

namespace EPM.Application.Queries.Categories;

public record GetCategoriesSelectionListQuery(string? searchText = null)
    : IRequest<Result<IList<TreeSelectionListDto>>>;

public class GetCategoriesSelectionListQueryHandler
    : GetSelectionListQueryHandler<GetCategoriesSelectionListQuery, TreeSelectionListDto>
{
    private readonly ITreeQueryService<Category, CategoryDto, Guid> _service;

    public GetCategoriesSelectionListQueryHandler(
        ITreeQueryService<Category, CategoryDto, Guid> service,
        ILogger<GetCategoriesSelectionListQueryHandler> logger) : base(logger)
    {
        _service = service;
    }

    protected override Task<IReadOnlyList<TreeSelectionListDto>> ExecuteAsync(
        GetCategoriesSelectionListQuery request, CancellationToken ct)
        => _service.GetTreeSelectionListAsync(request.searchText, ct);
}