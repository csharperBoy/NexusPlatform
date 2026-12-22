using Core.Presentation.Controllers;
using EPM.Application.Abstractions.IndicatorValuePermissions;
using EPM.Application.Commands.IndicatorValuePermissions;
using EPM.Application.Queries.IndicatorValuePermissions;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using Template.Presentation.Attributes;
using Template.Presentation.Filters;

namespace EPM.Presentation.Controllers;

[ApiController]
[Route("api/Epm/[controller]")]
[ResourceKey("epm.indicatorvaluepermission")]
public class IndicatorValuePermissionController : BaseController
{
    [HttpGet("GetList")]
    [AuthorizeResourceByKey("View")]
    public async Task<IActionResult> GetList(
        [FromQuery] GetIndicatorValuePermissionsQuery? request = null)
    {
        var result = await Mediator.Send(request ?? new GetIndicatorValuePermissionsQuery());
        return HandleResult(result);
    }

    [HttpGet("{id:guid}")]
    [AuthorizeResourceByKey("View")]
    public async Task<IActionResult> GetById([FromRoute] Guid id)
    {
        var result = await Mediator.Send(new GetIndicatorValuePermissionByIdQuery(id));
        return HandleResult(result);
    }

    [HttpPost("Create")]
    [AuthorizeResourceByKey("Create")]
    public async Task<IActionResult> Create(
        [FromBody] CreateIndicatorValuePermissionCommand command)
    {
        var result = await Mediator.Send(command);
        return HandleResult(result);
    }

    [HttpPut("{id:guid}")]
    [AuthorizeResourceByKey("Edit")]
    public async Task<IActionResult> Update(
        [FromRoute] Guid id,
        [FromBody] UpdateIndicatorValuePermissionCommand command)
    {
        var withId = command with { Id = id };
        var result = await Mediator.Send(withId);
        return HandleResult(result);
    }

    [HttpPost("delete/{id:guid}")]
    [AuthorizeResourceByKey("Delete")]
    public async Task<IActionResult> Delete([FromRoute] Guid id)
    {
        var result = await Mediator.Send(new DeleteIndicatorValuePermissionCommand(id));
        return HandleResult(result);
    }
    [HttpPost("Batch")]
    [AuthorizeResourceByKey("Create")]
    public async Task<IActionResult> BatchCreate(
    [FromBody] BatchCreateIndicatorValuePermissionsCommand command)
    {
        var result = await Mediator.Send(command);
        return HandleBatchResult(result);
    }

    [HttpPut("Batch")]
    [AuthorizeResourceByKey("Edit")]
    public async Task<IActionResult> BatchUpdate(
        [FromBody] BatchUpdateIndicatorValuePermissionsCommand command)
    {
        var result = await Mediator.Send(command);
        return HandleBatchResult(result);
    }

    [HttpPost("delete/Batch")]
    [AuthorizeResourceByKey("Delete")]
    public async Task<IActionResult> BatchDelete(
        [FromBody] BatchDeleteIndicatorValuePermissionsCommand command)
    {
        var result = await Mediator.Send(command);
        return HandleBatchResult(result);
    }

    [HttpPost("CheckAccess")]
    [AuthorizeResourceByKey("View")]
    public async Task<IActionResult> CheckAccess(
    [FromBody] CheckIndicatorValueAccessQuery command)
    {
        var result = await Mediator.Send(command);
        return HandleResult(result);
    }
}