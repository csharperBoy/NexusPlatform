using EPM.Application.Commands.IndicatorCategories;
using EPM.Application.Queries.IndicatorCategories;
using Microsoft.AspNetCore.Mvc;
using Template.Presentation.Attributes;
using Template.Presentation.Controllers.Base;

[ApiController]
[Route("api/Epm/[controller]")]
[ResourceKey("epm.indicatorcategory")]
public class IndicatorCategoryController : AssociationController<
    Guid, Guid,
    GetCategoriesByIndicatorQuery,
    GetIndicatorsByCategoryQuery,
    GetCategoriesByIndicatorBatchQuery,   // ← NEW
    SyncIndicatorCategoriesCommand>
{
}