using Core.Presentation.Controllers;
using Core.Shared.Results;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Queries;
using Template.Presentation.Filters;

namespace Template.Presentation.Controllers.Base;

public abstract class MasterDetailController<
    TMasterKey, TDetailKey, TDto,
    TListQuery, TBatchListQuery,
    TCreateCmd, TUpdateCmd, TDeleteCmd,
    TBatchCreateCmd, TBatchUpdateCmd, TBatchDeleteCmd>
    : BaseController
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TListQuery : class, IRequest<Result<PagedResult<TDto>>>, IHasMasterId<TMasterKey>, new()
    where TBatchListQuery : GetMasterDetailBatchQuery<TMasterKey, TDto>, new()
    where TDto : class
    where TCreateCmd : CreateMasterCommand<TMasterKey, TDetailKey>
    where TUpdateCmd : UpdateMasterCommand<TMasterKey, TDetailKey>
    where TDeleteCmd : DeleteMasterCommand<TMasterKey, TDetailKey>
    where TBatchCreateCmd : MasterDetailBatchCreateCommand<TMasterKey, TDetailKey, TCreateCmd>
    where TBatchUpdateCmd : MasterDetailBatchUpdateCommand<TMasterKey, TDetailKey, TUpdateCmd>
    where TBatchDeleteCmd : MasterDetailBatchDeleteCommand<TMasterKey, TDetailKey, TDeleteCmd>
{
    [HttpGet("GetList/{masterId}")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetList(
        [FromRoute] TMasterKey masterId, [FromQuery] TListQuery? request = null)
    {
        var query = (TListQuery)(request ?? new TListQuery()).WithMasterId(masterId);
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }

    /// <summary>
    /// batch fetch برای چند masterId — برای ستون detail در جدول master.
    /// </summary>
    [HttpPost("GetListBatch")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetListBatch(
        [FromBody] IReadOnlyList<TMasterKey>? masterIds)
    {
        var query = new TBatchListQuery
        {
            MasterIds = masterIds ?? Array.Empty<TMasterKey>()
        };
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }

    [HttpPost("Create/{masterId}")]
    [AuthorizeResourceByKey("Create")]
    public virtual async Task<IActionResult> Create(
        [FromRoute] TMasterKey masterId, [FromBody] TCreateCmd command)
    {
        var cmd = (TCreateCmd)command.WithMasterId(masterId);
        var result = await Mediator.Send(cmd);
        return HandleResult(result);
    }

    [HttpPost("Batch/{masterId}")]
    [AuthorizeResourceByKey("Create")]
    public virtual async Task<IActionResult> BatchCreate(
        [FromRoute] TMasterKey masterId, [FromBody] TBatchCreateCmd command)
    {
        var cmd = (TBatchCreateCmd)command.WithMasterId(masterId);
        var result = await Mediator.Send(cmd);
        return HandleBatchResult(result);
    }

    [HttpPut("Update/{masterId}/{id}")]
    [AuthorizeResourceByKey("Edit")]
    public virtual async Task<IActionResult> Update(
        [FromRoute] TMasterKey masterId, [FromRoute] TDetailKey id, [FromBody] TUpdateCmd command)
    {
        var cmd = (TUpdateCmd)command.WithMasterAndId(masterId, id);
        var result = await Mediator.Send(cmd);
        return HandleResult(result);
    }

    [HttpPut("Batch/{masterId}")]
    [AuthorizeResourceByKey("Edit")]
    public virtual async Task<IActionResult> BatchUpdate(
        [FromRoute] TMasterKey masterId, [FromBody] TBatchUpdateCmd command)
    {
        var cmd = (TBatchUpdateCmd)command.WithMasterId(masterId);
        var result = await Mediator.Send(cmd);
        return HandleBatchResult(result);
    }

    [HttpPost("delete/{masterId}/{id}")]
    [AuthorizeResourceByKey("Delete")]
    public virtual async Task<IActionResult> Delete(
        [FromRoute] TMasterKey masterId, [FromRoute] TDetailKey id, [FromBody] TDeleteCmd command)
    {
        var cmd = (TDeleteCmd)command.WithMasterAndId(masterId, id);
        var result = await Mediator.Send(cmd);
        return HandleResult(result);
    }

    [HttpPost("delete/Batch/{masterId}")]
    [AuthorizeResourceByKey("Delete")]
    public virtual async Task<IActionResult> BatchDelete(
        [FromRoute] TMasterKey masterId, [FromBody] TBatchDeleteCmd command)
    {
        var cmd = (TBatchDeleteCmd)command.WithMasterId(masterId);
        var result = await Mediator.Send(cmd);
        return HandleBatchResult(result);
    }
}