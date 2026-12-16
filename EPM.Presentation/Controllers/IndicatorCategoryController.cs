using EPM.Application.Commands.IndicatorCategories;
using EPM.Application.DTOs.Categories;
using EPM.Application.DTOs.Indicators;
using EPM.Application.Queries.IndicatorCategories;
using Microsoft.AspNetCore.Mvc;
using Template.Presentation.Attributes;
using Template.Presentation.Controllers.Base;

namespace EPM.Presentation.Controllers;

[ApiController]
[Route("api/Epm/[controller]")]
[ResourceKey("epm.indicatorcategory")]
public class IndicatorCategoryController : AssociationController<
    Guid, Guid,
    IndicatorDto, CategoryDto,
    GetCategoriesByIndicatorQuery, GetIndicatorsByCategoryQuery,
    GetCategoriesByIndicatorBatchQuery, GetIndicatorsByCategoryBatchQuery,
    GetCategoriesFullByIndicatorQuery, GetIndicatorsFullByCategoryQuery,
    SyncCategoriesByIndicatorCommand, SyncIndicatorsByCategoryCommand>
{
}