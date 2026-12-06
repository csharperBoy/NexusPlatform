using Core.Presentation.Controllers;
using Core.Presentation.Filters;
using EPM.Application.Commands.Indicator;
using EPM.Application.Queries.Indicator;
using Microsoft.AspNetCore.Mvc;

namespace EPM.Presentation.Controllers
{
   
    [ApiController]
    [Route("api/Epm/[controller]")]
    public class IndicatorController : BaseController
    {
        [HttpGet("GetResourcePermissions")]
        [AuthorizeResource("epm.indicator", "View")]
        public IActionResult GetResourcePermissions()
        {
            // TODO: از permission service واقعی. برای MVP همه‌چیز مجاز.
            return Ok(new Core.Shared.Results.ResourcePermissions(false, true, false, false));
        }
        /* ═══════════ Queries ═══════════ */

        [HttpGet("GetList")]
        [AuthorizeResource("epm.indicator", "View")]
        public async Task<IActionResult> GetList([FromQuery] GetIndicatorsListQuery? request = null)
        {
            var result = await Mediator.Send(request ?? new GetIndicatorsListQuery());
            return HandleResult(result);
        }

        [HttpGet("GetSelectionList")]
        [AuthorizeResource("epm.indicator", "View")]
        public async Task<IActionResult> GetSelectionList([FromQuery] GetIndicatorsSelectionListQuery? request = null)
        {
            var result = await Mediator.Send(request ?? new GetIndicatorsSelectionListQuery());
            return HandleResult(result);
        }

        /* ═══════════ Commands ═══════════ */

        [HttpPost("Create")]
        [AuthorizeResource("epm.indicator", "Create")]
        public async Task<IActionResult> CreateIndicator([FromBody] CreateIndicatorCommand command)
        {
            var result = await Mediator.Send(command);
            return HandleResult(result);
        }

        [HttpPost("Batch")]
        [AuthorizeResource("epm.indicator", "Create")]
        public async Task<IActionResult> BatchCreateIndicators([FromBody] BatchCreateIndicatorCommand command)
        {
            var result = await Mediator.Send(command);
            return HandleBatchResult(result);
        }

        [HttpPut("{id:guid}")]
        [AuthorizeResource("epm.indicator", "Edit")]
        public async Task<IActionResult> UpdateIndicator(Guid id, [FromBody] UpdateIndicatorCommand command)
        {
            var updatedCommand = command with { Id = id };
            var result = await Mediator.Send(updatedCommand);
            return HandleResult(result);
        }

        [HttpPut("Batch")]
        [AuthorizeResource("epm.indicator", "Edit")]
        public async Task<IActionResult> BatchUpdateIndicator([FromBody] BatchUpdateIndicatorCommand command)
        {
            var result = await Mediator.Send(command);
            return HandleBatchResult(result);
        }

        [HttpPost("delete/{id:guid}")]
        [AuthorizeResource("epm.indicator", "Delete")]
        public async Task<IActionResult> Delete(Guid id, [FromBody] DeleteIndicatorCommand command)
        {
            var deletedCommand = command with { Id = id };
            var result = await Mediator.Send(deletedCommand);
            return HandleResult(result);
        }

        [HttpPost("delete/Batch")]
        [AuthorizeResource("epm.indicator", "Delete")]
        public async Task<IActionResult> BatchDeleteIndicators([FromBody] BatchDeleteIndicatorCommand command)
        {
            var result = await Mediator.Send(command);
            return HandleBatchResult(result);
        }
    }
}
