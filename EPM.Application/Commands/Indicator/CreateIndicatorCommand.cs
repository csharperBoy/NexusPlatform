using Core.Shared.Results;
using EPM.Application.Abstractions.Indicator;
using EPM.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;
using System;

namespace EPM.Application.Commands.Indicator
{
    public record CreateIndicatorCommand(
        string Code,
        string Title,
        IndicatorType Type,
        IndicatorManuality Manuality,
        IndicatorPeriod Period,
        IndicatorMeasure Measure,
        IndicatorDesirability Desirability,
        string? LkpForm,
        string? Formula,
        string? Description,
        DateTime? EffectiveFrom,
        DateTime? EffectiveTo,
        bool IsCurrent
    ) : IRequest<Result<Guid>>;

    public class CreateIndicatorCommandHandler
        : IRequestHandler<CreateIndicatorCommand, Result<Guid>>
    {
        private readonly IIndicatorCommandService _service;
        private readonly ILogger<CreateIndicatorCommandHandler> _logger;

        public CreateIndicatorCommandHandler(
            IIndicatorCommandService service,
            ILogger<CreateIndicatorCommandHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<Result<Guid>> Handle(
            CreateIndicatorCommand request,
            CancellationToken cancellationToken)
        {
            try
            {
                _logger.LogInformation("Creating Indicator: {Title}", request.Title);

                Guid id = await _service.CreateAsync(
                    request.Code,
                    request.Title,
                    request.Type,
                    request.Manuality,
                    request.Period,
                    request.Measure,
                    request.Desirability,
                    request.LkpForm ?? "",
                    request.Formula,
                    request.Description,
                    request.EffectiveFrom,
                    request.EffectiveTo,
                    request.IsCurrent);

                await _service.SaveAsync();

                _logger.LogInformation("Indicator created: {Id} ({Title})", id, request.Title);

                return Result<Guid>.Ok(id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to create Indicator: {Title}", request.Title);
                return Result<Guid>.Fail(ex.Message);
            }
        }
    }
}