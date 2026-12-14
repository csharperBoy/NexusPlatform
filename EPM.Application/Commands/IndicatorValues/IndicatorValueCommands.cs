using Core.Domain.Common;
using EPM.Application.Abstractions.IndicatorValues;
using EPM.Domain.Entities;
using EPM.Domain.Enums;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.IndicatorValues;

// ─── Create ───
public record CreateIndicatorValueCommand(
    IndicatorValueType Type,
    string LkpShift,
    DateTime DateTime,
    decimal Value,
    decimal ValueCumulative,
    string? Description = null
) : CreateMasterCommand<Guid, Guid>
{
    public override Guid MasterId { get; init; }
    public override CreateMasterCommand<Guid, Guid> WithMasterId(Guid id) => this with { MasterId = id };
}

public class CreateIndicatorValueCommandHandler
    : MasterDetailCreateCommandHandler<
        CreateIndicatorValueCommand, IndicatorValue, Guid, Guid,
        UpdateIndicatorValueCommand, DeleteIndicatorValueCommand>
{
    public CreateIndicatorValueCommandHandler(
        IIndicatorValueService service,
        ILogger<CreateIndicatorValueCommandHandler> logger) : base(service, logger) { }
}

// ─── Update ───
public record UpdateIndicatorValueCommand(
    Optional<IndicatorValueType> Type,
    Optional<string> LkpShift,
    Optional<DateTime> DateTime,
    Optional<decimal> Value,
    Optional<decimal> ValueCumulative,
    Optional<string?> Description
) : UpdateMasterCommand<Guid, Guid>
{
    public override Guid Id { get; init; }
    public override Guid MasterId { get; init; }

    public override UpdateCommand<Guid> WithId(Guid id) => this with { Id = id };
    public override UpdateMasterCommand<Guid, Guid> WithMasterAndId(Guid masterId, Guid id)
        => this with { MasterId = masterId, Id = id };
}

public class UpdateIndicatorValueCommandHandler
    : MasterDetailUpdateCommandHandler<
        UpdateIndicatorValueCommand, IndicatorValue, Guid, Guid,
        CreateIndicatorValueCommand, DeleteIndicatorValueCommand>
{
    public UpdateIndicatorValueCommandHandler(
        IIndicatorValueService service,
        ILogger<UpdateIndicatorValueCommandHandler> logger) : base(service, logger) { }
}

// ─── Delete ───
public record DeleteIndicatorValueCommand : DeleteMasterCommand<Guid, Guid>
{
    public override Guid Id { get; init; }
    public override Guid MasterId { get; init; }

    public override DeleteCommand<Guid> WithId(Guid id) => this with { Id = id };
    public override DeleteMasterCommand<Guid, Guid> WithMasterAndId(Guid masterId, Guid id)
        => this with { MasterId = masterId, Id = id };
}

public class DeleteIndicatorValueCommandHandler
    : MasterDetailDeleteCommandHandler<
        DeleteIndicatorValueCommand, IndicatorValue, Guid, Guid,
        CreateIndicatorValueCommand, UpdateIndicatorValueCommand>
{
    public DeleteIndicatorValueCommandHandler(
        IIndicatorValueService service,
        ILogger<DeleteIndicatorValueCommandHandler> logger) : base(service, logger) { }
}