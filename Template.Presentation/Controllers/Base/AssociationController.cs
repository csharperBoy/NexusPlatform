using Core.Presentation.Controllers;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using Template.Application.Common.Commands;
using Template.Application.Common.DTOs;
using Template.Application.Common.Queries;
using Template.Presentation.Filters;

namespace Template.Presentation.Controllers.Base;

public abstract class AssociationController<
    TLeftKey, TRightKey,
    TLeftDto, TRightDto,
    TRightsQuery, TLeftsQuery,
    TRightsBatchQuery, TLeftsBatchQuery,
    TRightsFullQuery, TLeftsFullQuery,
    TSyncCmd, TSyncLeftsCmd>
    : BaseController
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
    where TLeftDto : class
    where TRightDto : class
    where TRightsQuery : GetRightsByLeftQuery<TLeftKey>, new()
    where TLeftsQuery : GetLeftsByRightQuery<TRightKey>, new()
    where TRightsBatchQuery : GetRightsBatchQuery<TLeftKey, TRightKey>, new()
    where TLeftsBatchQuery : GetLeftsBatchQuery<TRightKey, TLeftKey>, new()
    where TRightsFullQuery : GetRightsFullQuery<TLeftKey, TRightDto>, new()
    where TLeftsFullQuery : GetLeftsFullQuery<TRightKey, TLeftDto>, new()
    where TSyncCmd : SyncRightsCommand<TLeftKey, TRightKey>, new()
    where TSyncLeftsCmd : SyncLeftsCommand<TRightKey, TLeftKey>, new()
{
    // ─── Rights (left side) ───
    [HttpGet("GetRights/{leftId}")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetRights([FromRoute] TLeftKey leftId)
    {
        var query = new TRightsQuery { LeftId = leftId };
        return HandleResult(await Mediator.Send(query));
    }

    [HttpGet("GetRightsFull/{leftId}")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetRightsFull([FromRoute] TLeftKey leftId)
    {
        var query = new TRightsFullQuery { LeftId = leftId };
        return HandleResult(await Mediator.Send(query));
    }

    [HttpPost("GetRightsBatch")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetRightsBatch(
        [FromBody] IReadOnlyList<TLeftKey>? leftIds)
    {
        var query = new TRightsBatchQuery { LeftIds = leftIds ?? Array.Empty<TLeftKey>() };
        return HandleResult(await Mediator.Send(query));
    }

    [HttpPost("SyncRights/{leftId}")]
    [AuthorizeResourceByKey("Edit")]
    public virtual async Task<IActionResult> Sync(
        [FromRoute] TLeftKey leftId,
        [FromBody] IReadOnlyList<SyncItem<TRightKey>>? items)
    {
        var command = new TSyncCmd { LeftId = leftId, Items = items ?? Array.Empty<SyncItem<TRightKey>>() };
        return HandleResult(await Mediator.Send(command));
    }

    // ─── Lefts (right side) ───
    [HttpGet("GetLefts/{rightId}")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetLefts([FromRoute] TRightKey rightId)
    {
        var query = new TLeftsQuery { RightId = rightId };
        return HandleResult(await Mediator.Send(query));
    }

    [HttpGet("GetLeftsFull/{rightId}")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetLeftsFull([FromRoute] TRightKey rightId)
    {
        var query = new TLeftsFullQuery { RightId = rightId };
        return HandleResult(await Mediator.Send(query));
    }

    [HttpPost("GetLeftsBatch")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetLeftsBatch(
        [FromBody] IReadOnlyList<TRightKey>? rightIds)
    {
        var query = new TLeftsBatchQuery { RightIds = rightIds ?? Array.Empty<TRightKey>() };
        return HandleResult(await Mediator.Send(query));
    }

    [HttpPost("SyncLefts/{rightId}")]
    [AuthorizeResourceByKey("Edit")]
    public virtual async Task<IActionResult> SyncLefts(
        [FromRoute] TRightKey rightId,
        [FromBody] IReadOnlyList<SyncItem<TLeftKey>>? items)
    {
        var command = new TSyncLeftsCmd { RightId = rightId, Items = items ?? Array.Empty<SyncItem<TLeftKey>>() };
        return HandleResult(await Mediator.Send(command));
    }
}