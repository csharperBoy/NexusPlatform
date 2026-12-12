using MediatR;
using Microsoft.AspNetCore.Mvc;
using Core.Presentation.Controllers;
using Core.Shared.DTOs;
using Core.Shared.Results;
using Template.Presentation.Filters;

namespace Template.Presentation.Controllers.Base;

public abstract class AssociationController<TKey, TRightsQuery, TLeftsQuery, TSyncCmd, TSyncResult>
    : BaseController
    where TKey : IEquatable<TKey>
    where TRightsQuery : IRequest<Result<IList<SelectionListDto>>>
    where TLeftsQuery : IRequest<Result<IList<SelectionListDto>>>
    where TSyncCmd : IRequest<Result<TSyncResult>>
{
    [HttpGet("GetRights/{leftId:guid}")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetRights([FromRoute] TKey leftId)
    {
        var query = MakeRightsQuery(leftId);
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }

    [HttpGet("GetLefts/{rightId:guid}")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetLefts([FromRoute] TKey rightId)
    {
        var query = MakeLeftsQuery(rightId);
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }

    [HttpPost("Sync/{leftId:guid}")]
    [AuthorizeResourceByKey("Edit")]
    public virtual async Task<IActionResult> Sync(
        [FromRoute] TKey leftId,
        [FromBody] object? body)
    {
        var command = MakeSyncCommand(leftId, body);
        var result = await Mediator.Send(command);
        return HandleResult(result);
    }

    protected abstract TRightsQuery MakeRightsQuery(TKey leftId);
    protected abstract TLeftsQuery MakeLeftsQuery(TKey rightId);
    protected abstract TSyncCmd MakeSyncCommand(TKey leftId, object? body);
}