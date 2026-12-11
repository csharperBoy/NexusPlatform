using Core.Presentation.Filters;
using EPM.Application.Commands.Categories;
using EPM.Application.DTOs.Categories;
using EPM.Application.Queries.Categories;
using Microsoft.AspNetCore.Mvc;
using Template.Presentation.Controllers.Base;

namespace EPM.Presentation.Controllers;

[ApiController]
[Route("api/Epm/[controller]")]
public class CategoryController : TreeEntityController
{
    /* ═══════════ Queries ═══════════ */

    [HttpGet("GetList")]
    [AuthorizeResource("epm.category", "View")]
    public Task<IActionResult> GetList([FromQuery] GetCategoryListQuery? request = null)
        => SendList<GetCategoryListQuery, CategoryDto>(request ?? new GetCategoryListQuery());

    [HttpGet("GetSelectionList")]
    [AuthorizeResource("epm.category", "View")]
    public Task<IActionResult> GetSelectionList([FromQuery] GetCategoriesSelectionListQuery? request = null)
        => SendTreeSelection(request ?? new GetCategoriesSelectionListQuery());

    /* ═══════════ Commands ═══════════ */

    [HttpPost("Create")]
    [AuthorizeResource("epm.category", "Create")]
    public Task<IActionResult> CreateCategory([FromBody] CreateCategoryCommand command)
        => SendCreate<CreateCategoryCommand, Guid>(command);

    [HttpPost("Batch")]
    [AuthorizeResource("epm.category", "Create")]
    public Task<IActionResult> BatchCreateCategories([FromBody] BatchCreateCategoryCommand command)
        => SendBatchCreate<BatchCreateCategoryCommand, Guid>(command);

    [HttpPut("{id:guid}")]
    [AuthorizeResource("epm.category", "Edit")]
    public Task<IActionResult> UpdateCategory(Guid id, [FromBody] UpdateCategoryCommand command)
        => SendUpdate(command with { Id = id });

    [HttpPut("Batch")]
    [AuthorizeResource("epm.category", "Edit")]
    public Task<IActionResult> BatchUpdateCategory([FromBody] BatchUpdateCategoryCommand command)
        => SendBatchUpdate(command);

    [HttpPost("delete/{id:guid}")]
    [AuthorizeResource("epm.category", "Delete")]
    public Task<IActionResult> Delete(Guid id, [FromBody] DeleteCategoryCommand command)
        => SendDelete(command with { Id = id });

    [HttpPost("delete/Batch")]
    [AuthorizeResource("epm.category", "Delete")]
    public Task<IActionResult> BatchDeleteCategories([FromBody] BatchDeleteCategoryCommand command)
        => SendBatchDelete(command);
}