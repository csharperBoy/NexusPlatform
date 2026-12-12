using Core.Domain.Common;
using EPM.Application.Abstractions.IndicatorValues;
using EPM.Domain.Entities;
using EPM.Domain.Enums;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.IndicatorValues;

// ─── Create ───
public record CreateIndicatorValueCommand(
    Guid MasterId,
    IndicatorValueType Type,
    string LkpShift,
    DateTime DateTime,
    decimal Value,
    decimal ValueCumulative,
    string? Description = null
) : CreateCommand<Guid>, IHasMasterId<Guid>;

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
    Guid MasterId,
    Guid Id,
    Optional<IndicatorValueType> Type,
    Optional<string> LkpShift,
    Optional<DateTime> DateTime,
    Optional<decimal> Value,
    Optional<decimal> ValueCumulative,
    Optional<string?> Description
) : UpdateCommand<Guid>, IHasMasterId<Guid>;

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
public record DeleteIndicatorValueCommand(Guid MasterId, Guid Id)
    : DeleteCommand<Guid>, IHasMasterId<Guid>;

public class DeleteIndicatorValueCommandHandler
    : MasterDetailDeleteCommandHandler<
        DeleteIndicatorValueCommand, IndicatorValue, Guid, Guid,
        CreateIndicatorValueCommand, UpdateIndicatorValueCommand>
{
    public DeleteIndicatorValueCommandHandler(
        IIndicatorValueService service,
        ILogger<DeleteIndicatorValueCommandHandler> logger) : base(service, logger) { }
}