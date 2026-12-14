using MediatR;
using Microsoft.AspNetCore.Mvc;
using Core.Presentation.Controllers;
using Core.Shared.DTOs;
using Core.Shared.Results;
using Template.Application.Common.Commands;
using Template.Application.Common.DTOs;
using Template.Application.Common.Queries;
using Template.Presentation.Filters;
using Microsoft.AspNetCore.Http;

namespace Template.Presentation.Controllers.Base;

public abstract class AssociationController<
    TLeftKey, TRightKey,
    TRightsQuery, TLeftsQuery, TSyncCmd>
    : BaseController
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
    where TRightsQuery : GetRightsByLeftQuery<TLeftKey>, new()
    where TLeftsQuery : GetLeftsByRightQuery<TRightKey>, new()
    where TSyncCmd : SyncCommand<TLeftKey, TRightKey>, new()
{
    [HttpGet("GetRights/{leftId}")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetRights([FromRoute] TLeftKey leftId)
    {
        var query = new TRightsQuery { LeftId = leftId };
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }

    [HttpGet("GetLefts/{rightId}")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetLefts([FromRoute] TRightKey rightId)
    {
        var query = new TLeftsQuery { RightId = rightId };
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }

    [HttpPost("Sync/{leftId}")]
    [AuthorizeResourceByKey("Edit")]
    public virtual async Task<IActionResult> Sync(
        [FromRoute] TLeftKey leftId, [FromBody] object? body)
    {
        IReadOnlyList<SyncItem<TRightKey>> items = body switch
        {
            null => new List<SyncItem<TRightKey>>(),
            List<SyncItem<TRightKey>> list => list,
            _ => throw new BadHttpRequestException(
                "Sync body must be an array of { id, description? }")
        };

        var command = new TSyncCmd { LeftId = leftId, Items = items };
        var result = await Mediator.Send(command);
        return HandleResult(result);
    }
}