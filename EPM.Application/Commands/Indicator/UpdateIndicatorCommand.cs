using Core.Domain.Common;
using Core.Shared.Results;
using EPM.Application.Abstractions.Indicator;
using EPM.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace EPM.Application.Commands.Indicator
{
    public record UpdateIndicatorCommand(
        Guid Id,
        Optional<string> Code,
        Optional<string> Title,
        Optional<IndicatorType> Type,
        Optional<IndicatorManuality> Manuality,
        Optional<IndicatorPeriod> Period,
        Optional<IndicatorMeasure> Measure,
        Optional<IndicatorDesirability> Desirability,
        Optional<string?> LkpForm,
        Optional<string?> Formula,
        Optional<string?> Description,
        Optional<DateTime?> EffectiveFrom,
        Optional<DateTime?> EffectiveTo,
        Optional<bool> IsCurrent
    ) : IRequest<Result<bool>>;

    public class UpdateIndicatorCommandHandler
        : IRequestHandler<UpdateIndicatorCommand, Result<bool>>
    {
        private readonly IIndicatorCommandService _service;
        private readonly ILogger<UpdateIndicatorCommandHandler> _logger;

        public UpdateIndicatorCommandHandler(
            IIndicatorCommandService service,
            ILogger<UpdateIndicatorCommandHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<Result<bool>> Handle(
            UpdateIndicatorCommand command,
            CancellationToken cancellationToken)
        {
            try
            {
                _logger.LogInformation(
                    "Updating Indicator: {Id}", command.Id);

                await _service.UpdateAsync(command);
                await _service.SaveAsync();

                return Result<bool>.Ok(true);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex,
                    "Failed to update Indicator: {Id}", command.Id);
                return Result<bool>.Fail(ex.Message);
            }
        }
    }
}