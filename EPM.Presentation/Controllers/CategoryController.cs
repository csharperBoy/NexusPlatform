using EPM.Application.Commands.Categories;
using EPM.Application.DTOs.Categories;
using EPM.Application.Queries.Categories;
using Microsoft.AspNetCore.Mvc;
using Template.Presentation.Attributes;
using Template.Presentation.Controllers.Base;

namespace EPM.Presentation.Controllers;

[ApiController]
[Route("api/Epm/[controller]")]
[ResourceKey("epm.category")]
public class CategoryController : TreeEntityController<
    Guid,
    GetCategoryListQuery, CategoryDto,
    GetCategoriesSelectionListQuery, Core.Shared.DTOs.TreeSelectionListDto,
    CreateCategoryCommand, UpdateCategoryCommand, DeleteCategoryCommand,
    BatchCreateCategoryCommand, BatchUpdateCategoryCommand, BatchDeleteCategoryCommand>
{
    protected override UpdateCategoryCommand WithId(UpdateCategoryCommand cmd, Guid id)
        => cmd with { Id = id };

    protected override DeleteCategoryCommand WithDeleteId(DeleteCategoryCommand cmd, Guid id)
        => cmd with { Id = id };

    // APIهای خاص Category در آینده اینجا
}