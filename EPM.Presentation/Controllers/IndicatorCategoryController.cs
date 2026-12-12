using EPM.Application.Commands.IndicatorCategories;
using EPM.Application.Queries.IndicatorCategories;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Template.Application.Common.DTOs;
using Template.Presentation.Attributes;
using Template.Presentation.Controllers.Base;

namespace EPM.Presentation.Controllers;

[ApiController]
[Route("api/Epm/[controller]")]
[ResourceKey("epm.indicatorcategory")]
public class IndicatorCategoryController : AssociationController<
    Guid, Guid,
    GetCategoriesByIndicatorQuery,
    GetIndicatorsByCategoryQuery,
    SyncIndicatorCategoriesCommand,
    AssociationSyncResult<Guid>>
{
    protected override GetCategoriesByIndicatorQuery MakeRightsQuery(Guid leftId) => new(leftId);
    protected override GetIndicatorsByCategoryQuery MakeLeftsQuery(Guid rightId) => new(rightId);

    protected override SyncIndicatorCategoriesCommand MakeSyncCommand(Guid leftId, object? body)
    {
        var items = body switch
        {
            null => new List<SyncItem<Guid>>(),
            List<SyncItem<Guid>> list => list,
            _ => throw new BadHttpRequestException("Sync body must be an array of { id, description? }")
        };
        return new SyncIndicatorCategoriesCommand(leftId, items);
    }
}