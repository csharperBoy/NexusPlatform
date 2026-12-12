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
    CreateIndicatorValueCommand, UpdateIndicatorValueCommand, DeleteIndicatorValueCommand,
    BatchCreateIndicatorValuesCommand, BatchUpdateIndicatorValuesCommand, BatchDeleteIndicatorValuesCommand>
{
    protected override GetIndicatorValuesListQuery WithMasterId(
        GetIndicatorValuesListQuery query, Guid masterId)
        => query with { MasterId = masterId };

    protected override CreateIndicatorValueCommand WithMasterIdCreate(
        CreateIndicatorValueCommand cmd, Guid masterId)
        => cmd with { MasterId = masterId };

    protected override BatchCreateIndicatorValuesCommand WithMasterIdBatchCreate(
        BatchCreateIndicatorValuesCommand cmd, Guid masterId)
        => cmd with { MasterId = masterId };

    protected override UpdateIndicatorValueCommand WithMasterAndIdUpdate(
        UpdateIndicatorValueCommand cmd, Guid masterId, Guid id)
        => cmd with { MasterId = masterId, Id = id };

    protected override BatchUpdateIndicatorValuesCommand WithMasterIdBatchUpdate(
        BatchUpdateIndicatorValuesCommand cmd, Guid masterId)
        => cmd with { MasterId = masterId };

    protected override DeleteIndicatorValueCommand WithMasterAndIdDelete(
        DeleteIndicatorValueCommand cmd, Guid masterId, Guid id)
        => cmd with { MasterId = masterId, Id = id };

    protected override BatchDeleteIndicatorValuesCommand WithMasterIdBatchDelete(
        BatchDeleteIndicatorValuesCommand cmd, Guid masterId)
        => cmd with { MasterId = masterId };
}