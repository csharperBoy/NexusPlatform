using Core.Domain.Common;
using EPM.Application.Abstractions.Indicators;
using EPM.Domain.Entities;
using EPM.Domain.Enums;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Indicators;

public record UpdateIndicatorCommand(
    Guid Id,
    Optional<string> Code,
    Optional<string> Title,
    Optional<IndicatorType> Type,
    Optional<IndicatorManuality> Manuality,
    Optional<IndicatorPeriod> Period,
    Optional<IndicatorMeasure> Measure,
    Optional<IndicatorDesirability> Desirability,
    Optional<string> LkpForm,
    Optional<string?> Formula,
    Optional<string?> Description,
    Optional<DateTime?> EffectiveFrom,
    Optional<DateTime?> EffectiveTo,
    Optional<bool> IsCurrent
) : UpdateCommand<Guid>
{
    public override UpdateCommand<Guid> WithId(Guid id) => this with { Id = id };
}

public class UpdateIndicatorCommandHandler
    : UpdateCommandHandler<UpdateIndicatorCommand, Indicator, Guid, CreateIndicatorCommand>
{
    public UpdateIndicatorCommandHandler(
       IIndicatorService service,
        ILogger<UpdateIndicatorCommandHandler> logger) : base(service, logger) { }
}