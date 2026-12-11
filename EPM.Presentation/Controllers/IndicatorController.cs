using Core.Presentation.Filters;
using EPM.Application.Commands.Indicators;
using EPM.Application.DTOs.Indicators;
using EPM.Application.Queries.Indicators;
using Microsoft.AspNetCore.Mvc;
using Template.Presentation.Controllers.Base;

namespace EPM.Presentation.Controllers;

[ApiController]
[Route("api/Epm/[controller]")]
public class IndicatorController : FlatEntityController
{
    /* ═══════════ Queries ═══════════ */

    [HttpGet("GetList")]
    [AuthorizeResource("epm.indicator", "View")]
    public Task<IActionResult> GetList([FromQuery] GetIndicatorsListQuery? request = null)
        => SendList<GetIndicatorsListQuery, IndicatorDto>(request ?? new GetIndicatorsListQuery());

    [HttpGet("GetSelectionList")]
    [AuthorizeResource("epm.indicator", "View")]
    public Task<IActionResult> GetSelectionList([FromQuery] GetIndicatorsSelectionListQuery? request = null)
        => SendSelection<GetIndicatorsSelectionListQuery, IndicatorDto>(request ?? new GetIndicatorsSelectionListQuery());

    /* ═══════════ Commands ═══════════ */

    [HttpPost("Create")]
    [AuthorizeResource("epm.indicator", "Create")]
    public Task<IActionResult> CreateIndicator([FromBody] CreateIndicatorCommand command)
        => SendCreate<CreateIndicatorCommand, Guid>(command);

    [HttpPost("Batch")]
    [AuthorizeResource("epm.indicator", "Create")]
    public Task<IActionResult> BatchCreateIndicators([FromBody] BatchCreateIndicatorCommand command)
        => SendBatchCreate<BatchCreateIndicatorCommand, Guid>(command);

    [HttpPut("{id:guid}")]
    [AuthorizeResource("epm.indicator", "Edit")]
    public Task<IActionResult> UpdateIndicator(Guid id, [FromBody] UpdateIndicatorCommand command)
        => SendUpdate(command with { Id = id });

    [HttpPut("Batch")]
    [AuthorizeResource("epm.indicator", "Edit")]
    public Task<IActionResult> BatchUpdateIndicator([FromBody] BatchUpdateIndicatorCommand command)
        => SendBatchUpdate(command);

    [HttpPost("delete/{id:guid}")]
    [AuthorizeResource("epm.indicator", "Delete")]
    public Task<IActionResult> Delete(Guid id, [FromBody] DeleteIndicatorCommand command)
        => SendDelete(command with { Id = id });

    [HttpPost("delete/Batch")]
    [AuthorizeResource("epm.indicator", "Delete")]
    public Task<IActionResult> BatchDeleteIndicators([FromBody] BatchDeleteIndicatorCommand command)
        => SendBatchDelete(command);
}