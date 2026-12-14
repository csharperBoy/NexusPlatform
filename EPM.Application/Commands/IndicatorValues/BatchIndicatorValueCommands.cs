using EPM.Application.Abstractions.IndicatorValues;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.IndicatorValues;

// ─── Batch Create ───
public record BatchCreateIndicatorValuesCommand : MasterDetailBatchCreateCommand<Guid, Guid, CreateIndicatorValueCommand>
{
    public override Guid MasterId { get; init; }
    public override List<CreateIndicatorValueCommand> Commands { get; init; } = new();

    public override MasterDetailBatchCreateCommand<Guid, Guid, CreateIndicatorValueCommand> WithMasterId(Guid masterId)
        => this with { MasterId = masterId };

    public BatchCreateIndicatorValuesCommand() { }
    public BatchCreateIndicatorValuesCommand(Guid masterId, List<CreateIndicatorValueCommand> commands)
    {
        MasterId = masterId;
        Commands = commands;
    }
}

public class BatchCreateIndicatorValuesCommandHandler
    : MasterDetailBatchCreateCommandHandler<
        BatchCreateIndicatorValuesCommand, CreateIndicatorValueCommand, EPM.Domain.Entities.IndicatorValue, Guid, Guid,
        UpdateIndicatorValueCommand, DeleteIndicatorValueCommand>
{
    public BatchCreateIndicatorValuesCommandHandler(IIndicatorValueService service) : base(service) { }
}

// ─── Batch Update ───
public record BatchUpdateIndicatorValuesCommand : MasterDetailBatchUpdateCommand<Guid, Guid, UpdateIndicatorValueCommand>
{
    public override Guid MasterId { get; init; }
    public override List<UpdateIndicatorValueCommand> Commands { get; init; } = new();

    public override MasterDetailBatchUpdateCommand<Guid, Guid, UpdateIndicatorValueCommand> WithMasterId(Guid masterId)
        => this with { MasterId = masterId };

    public BatchUpdateIndicatorValuesCommand() { }
    public BatchUpdateIndicatorValuesCommand(Guid masterId, List<UpdateIndicatorValueCommand> commands)
    {
        MasterId = masterId;
        Commands = commands;
    }
}

public class BatchUpdateIndicatorValuesCommandHandler
    : MasterDetailBatchUpdateCommandHandler<
        BatchUpdateIndicatorValuesCommand, UpdateIndicatorValueCommand, EPM.Domain.Entities.IndicatorValue, Guid, Guid,
        CreateIndicatorValueCommand, DeleteIndicatorValueCommand>
{
    public BatchUpdateIndicatorValuesCommandHandler(IIndicatorValueService service) : base(service) { }
}

// ─── Batch Delete ───
public record BatchDeleteIndicatorValuesCommand : MasterDetailBatchDeleteCommand<Guid, Guid, DeleteIndicatorValueCommand>
{
    public override Guid MasterId { get; init; }
    public override List<DeleteIndicatorValueCommand> Commands { get; init; } = new();

    public override MasterDetailBatchDeleteCommand<Guid, Guid, DeleteIndicatorValueCommand> WithMasterId(Guid masterId)
        => this with { MasterId = masterId };

    public BatchDeleteIndicatorValuesCommand() { }
    public BatchDeleteIndicatorValuesCommand(Guid masterId, List<DeleteIndicatorValueCommand> commands)
    {
        MasterId = masterId;
        Commands = commands;
    }
}

public class BatchDeleteIndicatorValuesCommandHandler
    : MasterDetailBatchDeleteCommandHandler<
        BatchDeleteIndicatorValuesCommand, DeleteIndicatorValueCommand, EPM.Domain.Entities.IndicatorValue, Guid, Guid,
        CreateIndicatorValueCommand, UpdateIndicatorValueCommand>
{
    public BatchDeleteIndicatorValuesCommandHandler(IIndicatorValueService service) : base(service) { }
}