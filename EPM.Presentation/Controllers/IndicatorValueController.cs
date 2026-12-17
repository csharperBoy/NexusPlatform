using EPM.Application.Commands.IndicatorValues;
using EPM.Application.DTOs.Indicators;
using EPM.Application.Queries.IndicatorValues;
using Microsoft.AspNetCore.Mvc;
using Template.Presentation.Attributes;
using Template.Presentation.Controllers.Base;

namespace EPM.Presentation.Controllers;

[ApiController]
[Route("api/Epm/[controller]")]
[ResourceKey("epm.indicatorvalue")]
public class IndicatorValueController : MasterDetailController<
    Guid, Guid, IndicatorValueDto,
    GetIndicatorValuesListQuery,
    GetIndicatorValuesBatchQuery,   // ← NEW
    CreateIndicatorValueCommand, UpdateIndicatorValueCommand, DeleteIndicatorValueCommand,
    BatchCreateIndicatorValuesCommand, BatchUpdateIndicatorValuesCommand, BatchDeleteIndicatorValuesCommand>
{
}