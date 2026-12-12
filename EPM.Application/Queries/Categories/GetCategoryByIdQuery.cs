using EPM.Application.Abstractions.Categories;
using EPM.Application.DTOs.Categories;
using Template.Application.Common.Handlers;
using Template.Application.Common.Queries;

namespace EPM.Application.Queries.Categories;

public record GetCategoryByIdQuery(Guid Id) : GetSingleQuery<CategoryDto, Guid>(Id);

public class GetCategoryByIdQueryHandler : GetSingleQueryHandler<GetCategoryByIdQuery, CategoryDto>
{
    private readonly ICategoryService _service;

    public GetCategoryByIdQueryHandler(ICategoryService service) => _service = service;

    protected override Task<CategoryDto?> ExecuteAsync(GetCategoryByIdQuery request, CancellationToken ct)
        => _service.GetSingleAsync(request.Id, ct);
}