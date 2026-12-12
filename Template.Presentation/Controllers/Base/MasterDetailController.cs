using MediatR;
using Microsoft.AspNetCore.Mvc;
using Core.Presentation.Controllers;
using Core.Shared.Results;
using Template.Presentation.Filters;

namespace Template.Presentation.Controllers.Base;

public abstract class MasterDetailController<
    TMasterKey, TDetailKey, TDto,
    TListQuery,
    TCreateCmd, TUpdateCmd, TDeleteCmd,
    TBatchCreateCmd, TBatchUpdateCmd, TBatchDeleteCmd>
    : BaseController
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TListQuery : class, IRequest<Result<PagedResult<TDto>>>, new()
    where TDto : class
    where TCreateCmd : IRequest<Result<TDetailKey>>
    where TUpdateCmd : IRequest<Result<bool>>
    where TDeleteCmd : IRequest<Result<bool>>
    where TBatchCreateCmd : IRequest<BatchResult<TDetailKey>>
    where TBatchUpdateCmd : IRequest<BatchResult<bool>>
    where TBatchDeleteCmd : IRequest<BatchResult<bool>>
{
    [HttpGet("GetList/{masterId}")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetList(
        [FromRoute] TMasterKey masterId, [FromQuery] TListQuery? request = null)
    {
        var query = WithMasterId(request ?? new TListQuery(), masterId);
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }

    [HttpPost("Create/{masterId}")]
    [AuthorizeResourceByKey("Create")]
    public virtual async Task<IActionResult> Create(
        [FromRoute] TMasterKey masterId, [FromBody] TCreateCmd command)
    {
        var cmd = WithMasterIdCreate(command, masterId);
        var result = await Mediator.Send(cmd);
        return HandleResult(result);
    }

    [HttpPost("Batch/{masterId}")]
    [AuthorizeResourceByKey("Create")]
    public virtual async Task<IActionResult> BatchCreate(
        [FromRoute] TMasterKey masterId, [FromBody] TBatchCreateCmd command)
    {
        var cmd = WithMasterIdBatchCreate(command, masterId);
        var result = await Mediator.Send(cmd);
        return HandleBatchResult(result);
    }

    [HttpPut("Update/{masterId}/{id}")]
    [AuthorizeResourceByKey("Edit")]
    public virtual async Task<IActionResult> Update(
        [FromRoute] TMasterKey masterId, [FromRoute] TDetailKey id, [FromBody] TUpdateCmd command)
    {
        var cmd = WithMasterAndIdUpdate(command, masterId, id);
        var result = await Mediator.Send(cmd);
        return HandleResult(result);
    }

    [HttpPut("Batch/{masterId}")]
    [AuthorizeResourceByKey("Edit")]
    public virtual async Task<IActionResult> BatchUpdate(
        [FromRoute] TMasterKey masterId, [FromBody] TBatchUpdateCmd command)
    {
        var cmd = WithMasterIdBatchUpdate(command, masterId);
        var result = await Mediator.Send(cmd);
        return HandleBatchResult(result);
    }

    [HttpPost("delete/{masterId}/{id}")]
    [AuthorizeResourceByKey("Delete")]
    public virtual async Task<IActionResult> Delete(
        [FromRoute] TMasterKey masterId, [FromRoute] TDetailKey id, [FromBody] TDeleteCmd command)
    {
        var cmd = WithMasterAndIdDelete(command, masterId, id);
        var result = await Mediator.Send(cmd);
        return HandleResult(result);
    }

    [HttpPost("delete/Batch/{masterId}")]
    [AuthorizeResourceByKey("Delete")]
    public virtual async Task<IActionResult> BatchDelete(
        [FromRoute] TMasterKey masterId, [FromBody] TBatchDeleteCmd command)
    {
        var cmd = WithMasterIdBatchDelete(command, masterId);
        var result = await Mediator.Send(cmd);
        return HandleBatchResult(result);
    }

    // ===== Abstract builders =====
    protected abstract TListQuery WithMasterId(TListQuery query, TMasterKey masterId);
    protected abstract TCreateCmd WithMasterIdCreate(TCreateCmd cmd, TMasterKey masterId);
    protected abstract TBatchCreateCmd WithMasterIdBatchCreate(TBatchCreateCmd cmd, TMasterKey masterId);
    protected abstract TUpdateCmd WithMasterAndIdUpdate(TUpdateCmd cmd, TMasterKey masterId, TDetailKey id);
    protected abstract TBatchUpdateCmd WithMasterIdBatchUpdate(TBatchUpdateCmd cmd, TMasterKey masterId);
    protected abstract TDeleteCmd WithMasterAndIdDelete(TDeleteCmd cmd, TMasterKey masterId, TDetailKey id);
    protected abstract TBatchDeleteCmd WithMasterIdBatchDelete(TBatchDeleteCmd cmd, TMasterKey masterId);
}