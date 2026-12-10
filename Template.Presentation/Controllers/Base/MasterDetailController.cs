using MediatR;
using Microsoft.AspNetCore.Mvc;
using Core.Presentation.Controllers;
using Core.Shared.Results;

namespace Template.Presentation.Controllers.Base;

/// <summary>
/// پایه‌ی کنترلر برای Master-Detail 1:N. (فاز بعد — هنوز endpoint ندارد)
/// آماده‌ی ارث‌بری برای IndicatorController در آینده.
/// </summary>
public abstract class MasterDetailController : BaseController
{
    protected virtual string ResourceName
        => GetType().Name.Replace("Controller", "").ToLowerInvariant();
}