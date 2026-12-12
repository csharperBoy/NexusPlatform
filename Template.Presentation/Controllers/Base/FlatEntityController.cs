using MediatR;
using Microsoft.AspNetCore.Mvc;
using Core.Presentation.Controllers;
using Core.Shared.DTOs;
using Core.Shared.Results;
using Template.Presentation.Filters;

namespace Template.Presentation.Controllers.Base;

public abstract class FlatEntityController<
    TKey,
    TListQuery, TListDto,
    TSelectionQuery, TSelectionDto,
    TCreateCmd, TUpdateCmd, TDeleteCmd,
    TBatchCreateCmd, TBatchUpdateCmd, TBatchDeleteCmd>
    : BaseController
    where TKey : IEquatable<TKey>
    where TListQuery : class, IRequest<Result<PagedResult<TListDto>>>, new()
    where TListDto : class
    where TSelectionQuery : class, IRequest<Result<IList<TSelectionDto>>>, new()
    where TSelectionDto : class
    where TCreateCmd : IRequest<Result<TKey>>
    where TUpdateCmd : IRequest<Result<bool>>
    where TDeleteCmd : IRequest<Result<bool>>
    where TBatchCreateCmd : IRequest<BatchResult<TKey>>
    where TBatchUpdateCmd : IRequest<BatchResult<bool>>
    where TBatchDeleteCmd : IRequest<BatchResult<bool>>
{
    [HttpGet("GetList")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetList([FromQuery] TListQuery? request = null)
    {
        var result = await Mediator.Send(request ?? new TListQuery());
        return HandleResult(result);
    }

    [HttpGet("GetSelectionList")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetSelectionList([FromQuery] TSelectionQuery? request = null)
    {
        var result = await Mediator.Send(request ?? new TSelectionQuery());
        return HandleResult(result);
    }

    [HttpGet("{id}")]
    [AuthorizeResourceByKey("View")]
    public virtual async Task<IActionResult> GetById([FromRoute] TKey id)
    {
        var query = MakeGetByIdQuery(id);
        var result = await Mediator.Send(query);
        return HandleGetSingle(result);
    }

    [HttpPost("Create")]
    [AuthorizeResourceByKey("Create")]
    public virtual async Task<IActionResult> Create([FromBody] TCreateCmd command)
    {
        var result = await Mediator.Send(command);
        return HandleResult(result);
    }

    [HttpPost("Batch")]
    [AuthorizeResourceByKey("Create")]
    public virtual async Task<IActionResult> BatchCreate([FromBody] TBatchCreateCmd command)
    {
        var result = await Mediator.Send(command);
        return HandleBatchResult(result);
    }

    [HttpPut("{id}")]
    [AuthorizeResourceByKey("Edit")]
    public virtual async Task<IActionResult> Update([FromRoute] TKey id, [FromBody] TUpdateCmd command)
    {
        var withId = WithId(command, id);
        var result = await Mediator.Send(withId);
        return HandleResult(result);
    }

    [HttpPut("Batch")]
    [AuthorizeResourceByKey("Edit")]
    public virtual async Task<IActionResult> BatchUpdate([FromBody] TBatchUpdateCmd command)
    {
        var result = await Mediator.Send(command);
        return HandleBatchResult(result);
    }

    [HttpPost("delete/{id}")]
    [AuthorizeResourceByKey("Delete")]
    public virtual async Task<IActionResult> Delete([FromRoute] TKey id, [FromBody] TDeleteCmd command)
    {
        var withId = WithDeleteId(command, id);
        var result = await Mediator.Send(withId);
        return HandleResult(result);
    }

    [HttpPost("delete/Batch")]
    [AuthorizeResourceByKey("Delete")]
    public virtual async Task<IActionResult> BatchDelete([FromBody] TBatchDeleteCmd command)
    {
        var result = await Mediator.Send(command);
        return HandleBatchResult(result);
    }

    protected abstract IRequest<Result<TListDto?>> MakeGetByIdQuery(TKey id);
    protected abstract TUpdateCmd WithId(TUpdateCmd command, TKey id);
    protected abstract TDeleteCmd WithDeleteId(TDeleteCmd command, TKey id);

    protected IActionResult HandleGetSingle(Result<TListDto?> result)
    {
        if (!result.Succeeded) return BadRequest(result.Error);
        if (result.Data == null) return NotFound();
        return Ok(result.Data);
    }
}