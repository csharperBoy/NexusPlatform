using Core.Presentation.Controllers;
using Core.Presentation.Filters;
using EPM.Application.Commands.Category;
using EPM.Application.Queries.Category;
using MediatR;
using Microsoft.AspNetCore.Mvc;
namespace EPM.Presentation.Controllers
{
    [ApiController]
    [Route("api/Trader/[controller]")]
    public class CategoryController : BaseController
    {
        /* ═══════════ Queries ═══════════ */

        [HttpGet("GetList")]
        [AuthorizeResource("trader.account", "View")]
        public async Task<IActionResult> GetList([FromQuery] GetCategoryListQuery? request = null)
        {
            var result = await Mediator.Send(request ?? new GetCategoryListQuery());
            return HandleResult(result);
        }

        [HttpGet("GetSelectionList")]
        [AuthorizeResource("trader.account", "View")]
        public async Task<IActionResult> GetSelectionList([FromQuery] GetCategoriesSelectionListQuery? request = null)
        {
            var result = await Mediator.Send(request ?? new GetCategoriesSelectionListQuery());
            return HandleResult(result);
        }

        /* ═══════════ Commands ═══════════ */

        [HttpPost("Create")]
        [AuthorizeResource("trader.account", "Create")]
        public async Task<IActionResult> CreateCategory([FromBody] CreateCategoryCommand command)
        {
            var result = await Mediator.Send(command);
            return HandleResult(result);
        }
        [HttpPost("BatchCreate")]
        [AuthorizeResource("trader.account", "Create")]
        public async Task<IActionResult> BatchCreateCategories([FromBody] BatchCreateCategoryCommand command)
        {
            var result = await Mediator.Send(command);
            return HandleBatchResult(result);
        }

        [HttpPut("{id:guid}")]
        [AuthorizeResource("trader.account", "Edit")]
        public async Task<IActionResult> UpdateCategory(Guid id, [FromBody] UpdateCategoryCommand command)
        {
            var updatedCommand = command with { Id = id };
            var result = await Mediator.Send(updatedCommand);
            return HandleResult(result);
        }
        [HttpPut("BatchUpdate")]
        [HttpPut("{id:guid}")]
        [AuthorizeResource("trader.account", "Edit")]
        public async Task<IActionResult> BatchUpdateCategory( [FromBody] BatchUpdateCategoryCommand command)
        {
            var result = await Mediator.Send(command);
            return HandleBatchResult(result);
        }

        [HttpDelete("{id:guid}")]
        [AuthorizeResource("trader.account", "Delete")]
        public async Task<IActionResult> Delete(Guid id, [FromBody] DeleteCategoryCommand command)
        {

            var deletedCommand = command with { Id = id };
            var result = await Mediator.Send(deletedCommand);
            return HandleResult(result);
        }

        [HttpDelete("BatchDelete")]
        [AuthorizeResource("trader.account", "Delete")]
        public async Task<IActionResult> BatchDeleteCategories([FromBody] BatchDeleteCategoryCommand command)
        {
            var result = await Mediator.Send(command);
            return HandleBatchResult(result);
        }
    }
}   