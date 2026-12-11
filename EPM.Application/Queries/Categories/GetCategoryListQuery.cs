using Core.Shared.Results;
using EPM.Application.DTOs.Categories;
using EPM.Domain.Entities;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Handlers;

namespace EPM.Application.Queries.Categories;

public record GetCategoryListQuery(
    string? searchText = null, int? take = null, int? skip = null
) : IRequest<Result<PagedResult<CategoryDto>>>;

// فقط بخش handler تغییر می‌کند
public class GetCategoryListQueryHandler : GetListQueryHandler<GetCategoryListQuery, CategoryDto>
{
    private readonly ITreeQueryService<Category, CategoryDto, Guid> _service;

    public GetCategoryListQueryHandler(
        ITreeQueryService<Category, CategoryDto, Guid> service,
        ILogger<GetCategoryListQueryHandler> logger) : base(logger)
    {
        _service = service;
    }

    protected override Task<PagedResult<CategoryDto>> ExecuteAsync(
        GetCategoryListQuery request, CancellationToken ct)
        => _service.GetListAsync(request.searchText, request.take, request.skip, null, null, ct);
}