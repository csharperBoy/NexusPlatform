using EPM.Application.Commands.Indicators;
using EPM.Application.DTOs.Indicators;
using EPM.Application.Queries.Indicators;
using Microsoft.AspNetCore.Mvc;
using Template.Presentation.Attributes;
using Template.Presentation.Controllers.Base;

namespace EPM.Presentation.Controllers;

[ApiController]
[Route("api/Epm/[controller]")]
[ResourceKey("epm.indicator")]
public class IndicatorController : FlatEntityController<
    Guid,
    GetIndicatorsListQuery, IndicatorDto,
    GetIndicatorsSelectionListQuery, Core.Shared.DTOs.SelectionListDto,
    CreateIndicatorCommand, UpdateIndicatorCommand, DeleteIndicatorCommand,
    BatchCreateIndicatorCommand, BatchUpdateIndicatorCommand, BatchDeleteIndicatorCommand>
{
    protected override UpdateIndicatorCommand WithId(UpdateIndicatorCommand cmd, Guid id)
        => cmd with { Id = id };

    protected override DeleteIndicatorCommand WithDeleteId(DeleteIndicatorCommand cmd, Guid id)
        => cmd with { Id = id };

    // APIهای خاص Indicator در آینده اینجا
}