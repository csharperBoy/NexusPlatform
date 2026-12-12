using EPM.Application.Abstractions.IndicatorValues;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.IndicatorValues;

// ─── Batch Create ───
public record BatchCreateIndicatorValuesCommand(Guid MasterId, List<CreateIndicatorValueCommand> Commands)
    : MasterDetailBatchCreateCommand<Guid, Guid, CreateIndicatorValueCommand>(MasterId, Commands);

public class BatchCreateIndicatorValuesCommandHandler
    : MasterDetailBatchCreateCommandHandler<
        BatchCreateIndicatorValuesCommand, CreateIndicatorValueCommand, IndicatorValue, Guid, Guid,
        UpdateIndicatorValueCommand, DeleteIndicatorValueCommand>
{
    public BatchCreateIndicatorValuesCommandHandler(
        IIndicatorValueService service,
        ILogger<BatchCreateIndicatorValuesCommandHandler> logger) : base(service, logger) { }

    protected override CreateIndicatorValueCommand WithMasterId(CreateIndicatorValueCommand cmd, Guid masterId)
        => cmd with { MasterId = masterId };

    protected override string DescribeCommand(CreateIndicatorValueCommand cmd)
        => $"IndicatorValue (Type={cmd.Type}, Shift={cmd.LkpShift}, DateTime={cmd.DateTime:O})";
}

// ─── Batch Update ───
public record BatchUpdateIndicatorValuesCommand(Guid MasterId, List<UpdateIndicatorValueCommand> Commands)
    : MasterDetailBatchUpdateCommand<Guid, Guid, UpdateIndicatorValueCommand>(MasterId, Commands);

public class BatchUpdateIndicatorValuesCommandHandler
    : MasterDetailBatchUpdateCommandHandler<
        BatchUpdateIndicatorValuesCommand, UpdateIndicatorValueCommand, IndicatorValue, Guid, Guid,
        CreateIndicatorValueCommand, DeleteIndicatorValueCommand>
{
    public BatchUpdateIndicatorValuesCommandHandler(
        IIndicatorValueService service,
        ILogger<BatchUpdateIndicatorValuesCommandHandler> logger) : base(service, logger) { }

    protected override UpdateIndicatorValueCommand WithMasterId(UpdateIndicatorValueCommand cmd, Guid masterId)
        => cmd with { MasterId = masterId };

    protected override string DescribeCommand(UpdateIndicatorValueCommand cmd)
        => $"IndicatorValue {cmd.Id}";
}

// ─── Batch Delete ───
public record BatchDeleteIndicatorValuesCommand(Guid MasterId, List<DeleteIndicatorValueCommand> Commands)
    : MasterDetailBatchDeleteCommand<Guid, Guid, DeleteIndicatorValueCommand>(MasterId, Commands);

public class BatchDeleteIndicatorValuesCommandHandler
    : MasterDetailBatchDeleteCommandHandler<
        BatchDeleteIndicatorValuesCommand, DeleteIndicatorValueCommand, IndicatorValue, Guid, Guid,
        CreateIndicatorValueCommand, UpdateIndicatorValueCommand>
{
    public BatchDeleteIndicatorValuesCommandHandler(
        IIndicatorValueService service,
        ILogger<BatchDeleteIndicatorValuesCommandHandler> logger) : base(service, logger) { }

    protected override DeleteIndicatorValueCommand WithMasterId(DeleteIndicatorValueCommand cmd, Guid masterId)
        => cmd with { MasterId = masterId };
}