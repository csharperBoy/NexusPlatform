using MediatR;
using Microsoft.AspNetCore.Mvc;
using Core.Shared.DTOs;
using Core.Shared.Results;

namespace Template.Presentation.Controllers.Base;

/// <summary>
/// پایه‌ی کنترلر برای موجودیت‌های Tree.
/// فقط helper اضافه می‌کند — endpointها در concrete تعریف می‌شوند.
/// </summary>
public abstract class TreeEntityController : FlatEntityController
{
    [NonAction]
    protected async Task<IActionResult> SendTreeSelection<TQuery>(TQuery query)
        where TQuery : IRequest<Result<IList<TreeSelectionListDto>>>
    {
        var result = await Mediator.Send(query);
        return HandleResult(result);
    }
}