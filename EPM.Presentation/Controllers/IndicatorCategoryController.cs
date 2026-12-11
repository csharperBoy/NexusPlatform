using Core.Presentation.Filters;
using EPM.Application.Commands.IndicatorCategories;
using EPM.Application.Queries.IndicatorCategories;
using Microsoft.AspNetCore.Mvc;
using Template.Application.Common.DTOs;
using Template.Presentation.Controllers.Base;

namespace EPM.Presentation.Controllers;

[ApiController]
[Route("api/Epm/[controller]")]
public class IndicatorCategoryController : AssociationController
{
    /// <summary>
    /// دسته‌بندی‌های یک شاخص (Right side = Category).
    /// </summary>
    [HttpGet("GetRights/{leftId:guid}")]
    [AuthorizeResource("epm.indicatorcategory", "View")]
    public Task<IActionResult> GetCategories(Guid leftId)
        => SendRights(new GetCategoriesByIndicatorQuery(leftId));

    /// <summary>
    /// شاخص‌های یک دسته‌بندی (Left side = Indicator).
    /// </summary>
    [HttpGet("GetLefts/{rightId:guid}")]
    [AuthorizeResource("epm.indicatorcategory", "View")]
    public Task<IActionResult> GetIndicators(Guid rightId)
        => SendLefts(new GetIndicatorsByCategoryQuery(rightId));

    /// <summary>
    /// سینک کامل دسته‌بندی‌های یک شاخص (full replace با diff داخلی).
    /// </summary>
    [HttpPost("Sync/{leftId:guid}")]
    [AuthorizeResource("epm.indicatorcategory", "Edit")]
    public Task<IActionResult> Sync(Guid leftId, [FromBody] List<SyncItem<Guid>> items)
    {
        var cmd = new SyncIndicatorCategoriesCommand(leftId, items ?? new List<SyncItem<Guid>>());
        return SendSync<SyncIndicatorCategoriesCommand, Guid>(cmd);
    }
}