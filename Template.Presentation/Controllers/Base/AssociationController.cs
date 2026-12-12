using MediatR;
using Microsoft.AspNetCore.Mvc;
using Core.Presentation.Controllers;
using Core.Shared.DTOs;
using Core.Shared.Results;
using Template.Presentation.Filters;

namespace Template.Presentation.Controllers.Base;

public abstract class AssociationController<TLeftKey, TRightKey, TRightsQuery, TLeftsQuery, TSyncCmd, TSyncResult>
    : BaseController
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
    where TRightsQuery : IRequest<Result<IList<SelectionListDto>>>
    where TLeftsQuery : IRequest<Result<IList<SelectionListDto>>>
    where TSyncCmd : IRequest<Result<TSyncResult>>
{
    [HttpGet("GetRights/{leftId}")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetRights([FromRoute] TLeftKey leftId)
    {
        var query = MakeRightsQuery(leftId);
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }

    [HttpGet("GetLefts/{rightId}")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetLefts([FromRoute] TRightKey rightId)
    {
        var query = MakeLeftsQuery(rightId);
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }

    [HttpPost("Sync/{leftId}")]
    [AuthorizeResourceByKey("Edit")]
    public virtual async Task<IActionResult> Sync(
        [FromRoute] TLeftKey leftId,
        [FromBody] object? body)
    {
        var command = MakeSyncCommand(leftId, body);
        var result = await Mediator.Send(command);
        return HandleResult(result);
    }

    protected abstract TRightsQuery MakeRightsQuery(TLeftKey leftId);
    protected abstract TLeftsQuery MakeLeftsQuery(TRightKey rightId);
    protected abstract TSyncCmd MakeSyncCommand(TLeftKey leftId, object? body);
}