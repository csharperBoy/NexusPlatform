using EPM.Application.Common.Handlers;
using EPM.Domain.Entities;
using EPM.Domain.Enums;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Indicator;

public record CreateIndicatorCommand(
    string Code,
    string Title,
    IndicatorType Type,
    IndicatorManuality Manuality,
    IndicatorPeriod Period,
    IndicatorMeasure Measure,
    IndicatorDesirability Desirability,
    string LkpForm,
    string? Formula,
    string? Description,
    DateTime? EffectiveFrom,
    DateTime? EffectiveTo,
    bool IsCurrent
) : CreateCommand<Guid>;

public class CreateIndicatorCommandHandler
    : CreateCommandHandler<CreateIndicatorCommand, Indicator, Guid, UpdateIndicatorCommand>
{
    public CreateIndicatorCommandHandler(
        IFlatCommandService<Indicator, Guid, CreateIndicatorCommand, UpdateIndicatorCommand> service,
        ILogger<CreateIndicatorCommandHandler> logger) : base(service, logger) { }
}