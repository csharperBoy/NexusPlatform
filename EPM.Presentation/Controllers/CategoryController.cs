using System;
using System.Threading.Tasks;
using Core.Presentation.Controllers;
using Core.Presentation.Filters;
using EPM.Application.Commands.Categories;
using EPM.Application.Queries.Categories;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace EPM.Presentation.Controllers
{
    [ApiController]
    [Route("api/Epm/[controller]")]
    public class CategoryController : BaseController
    {
        [HttpGet("GetResourcePermissions")]
        [AuthorizeResource("epm.category", "View")]
        public IActionResult GetResourcePermissions()
        {
            // TODO: از permission service واقعی. برای MVP همه‌چیز مجاز.
            return Ok(new Core.Shared.Results.ResourcePermissions(true, true, true, true));
        }
        /* ═══════════ Queries ═══════════ */

        [HttpGet("GetList")]
        [AuthorizeResource("epm.category", "View")]
        public async Task<IActionResult> GetList([FromQuery] GetCategoryListQuery? request = null)
        {
            var result = await Mediator.Send(request ?? new GetCategoryListQuery());
            return HandleResult(result);
        }

        [HttpGet("GetSelectionList")]
        [AuthorizeResource("epm.category", "View")]
        public async Task<IActionResult> GetSelectionList([FromQuery] GetCategoriesSelectionListQuery? request = null)
        {
            var result = await Mediator.Send(request ?? new GetCategoriesSelectionListQuery());
            return HandleResult(result);
        }

        /* ═══════════ Commands ═══════════ */

        [HttpPost("Create")]
        [AuthorizeResource("epm.category", "Create")]
        public async Task<IActionResult> CreateCategory([FromBody] CreateCategoryCommand command)
        {
            var result = await Mediator.Send(command);
            return HandleResult(result);
        }

        [HttpPost("Batch")]
        [AuthorizeResource("epm.category", "Create")]
        public async Task<IActionResult> BatchCreateCategories([FromBody] BatchCreateCategoryCommand command)
        {
            var result = await Mediator.Send(command);
            return HandleBatchResult(result);
        }

        [HttpPut("{id:guid}")]
        [AuthorizeResource("epm.category", "Edit")]
        public async Task<IActionResult> UpdateCategory(Guid id, [FromBody] UpdateCategoryCommand command)
        {
            var updatedCommand = command with { Id = id };
            var result = await Mediator.Send(updatedCommand);
            return HandleResult(result);
        }

        [HttpPut("Batch")]
        [AuthorizeResource("epm.category", "Edit")]
        public async Task<IActionResult> BatchUpdateCategory([FromBody] BatchUpdateCategoryCommand command)
        {
            var result = await Mediator.Send(command);
            return HandleBatchResult(result);
        }

        [HttpPost("delete/{id:guid}")]
        [AuthorizeResource("epm.category", "Delete")]
        public async Task<IActionResult> Delete(Guid id, [FromBody] DeleteCategoryCommand command)
        {
            var deletedCommand = command with { Id = id };
            var result = await Mediator.Send(deletedCommand);
            return HandleResult(result);
        }

        [HttpPost("delete/Batch")]
        [AuthorizeResource("epm.category", "Delete")]
        public async Task<IActionResult> BatchDeleteCategories([FromBody] BatchDeleteCategoryCommand command)
        {
            var result = await Mediator.Send(command);
            return HandleBatchResult(result);
        }
    }
}