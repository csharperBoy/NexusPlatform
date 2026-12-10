using MediatR;
using Microsoft.AspNetCore.Mvc;
using Core.Presentation.Controllers;
using Core.Shared.DTOs;
using Core.Shared.Results;

namespace Template.Presentation.Controllers.Base;

/// <summary>
/// پایه‌ی کنترلر برای موجودیت‌های Flat.
/// کنترلر concrete فقط endpointها را با [AuthorizeResource] صریح تعریف می‌کند
/// و بدنه را به SendXxx helperها delegate می‌کند.
/// </summary>
public abstract class FlatEntityController : BaseController
{
    /// <summary>نام منابع برای Authorization (پیش‌فرض: نام کنترلر).</summary>
    protected virtual string ResourceName
        => GetType().Name.Replace("Controller", "").ToLowerInvariant();

    [NonAction]
    protected async Task<IActionResult> SendList<TQuery, TDto>(TQuery query)
        where TQuery : IRequest<Result<PagedResult<TDto>>>
        where TDto : class
    {
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }

    [NonAction]
    protected async Task<IActionResult> SendSelection<TQuery, TDto>(TQuery query)
        where TQuery : IRequest<Result<IList<SelectionListDto>>>
        where TDto : class
    {
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }

    [NonAction]
    protected async Task<IActionResult> SendCreate<TCmd, TKey>(TCmd command)
        where TCmd : IRequest<Result<TKey>>
        where TKey : IEquatable<TKey>
    {
        var result = await Mediator.Send(command);
        return HandleResult(result);
    }

    [NonAction]
    protected async Task<IActionResult> SendUpdate<TCmd>(TCmd command)
        where TCmd : IRequest<Result<bool>>
    {
        var result = await Mediator.Send(command);
        return HandleResult(result);
    }

    [NonAction]
    protected async Task<IActionResult> SendDelete<TCmd>(TCmd command)
        where TCmd : IRequest<Result<bool>>
    {
        var result = await Mediator.Send(command);
        return HandleResult(result);
    }

    [NonAction]
    protected async Task<IActionResult> SendBatchCreate<TCmd, TKey>(TCmd command)
        where TCmd : IRequest<BatchResult<TKey>>
        where TKey : IEquatable<TKey>
    {
        var result = await Mediator.Send(command);
        return HandleBatchResult(result);
    }

    [NonAction]
    protected async Task<IActionResult> SendBatchUpdate<TCmd>(TCmd command)
        where TCmd : IRequest<BatchResult<bool>>
    {
        var result = await Mediator.Send(command);
        return HandleBatchResult(result);
    }

    [NonAction]
    protected async Task<IActionResult> SendBatchDelete<TCmd>(TCmd command)
        where TCmd : IRequest<BatchResult<bool>>
    {
        var result = await Mediator.Send(command);
        return HandleBatchResult(result);
    }
}