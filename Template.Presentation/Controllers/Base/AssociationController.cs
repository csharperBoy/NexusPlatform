using MediatR;
using Microsoft.AspNetCore.Mvc;
using Core.Presentation.Controllers;
using Core.Shared.Results;
using Template.Application.Common.Commands;
using Template.Application.Common.DTOs;

namespace Template.Presentation.Controllers.Base;

/// <summary>
/// پایه‌ی کنترلر برای Association M:N.
/// Concrete فقط endpointهای GetRights / GetLefts / Sync را تعریف می‌کند.
/// </summary>
public abstract class AssociationController : BaseController
{
    protected virtual string ResourceName
        => GetType().Name.Replace("Controller", "").ToLowerInvariant();

    [NonAction]
    protected async Task<IActionResult> SendRights<TQuery>(TQuery query)
        where TQuery : IRequest<Result<IList<Core.Shared.DTOs.SelectionListDto>>>
    {
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }

    [NonAction]
    protected async Task<IActionResult> SendLefts<TQuery>(TQuery query)
        where TQuery : IRequest<Result<IList<Core.Shared.DTOs.SelectionListDto>>>
    {
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }

    [NonAction]
    protected async Task<IActionResult> SendSync<TCommand, TKey>(TCommand command)
        where TCommand : SyncCommand<TKey>
        where TKey : IEquatable<TKey>
    {
        var result = await Mediator.Send(command);
        return HandleResult(result);
    }
}