using Core.Shared.Results;
using EPM.Application.Abstractions.Indicator;
using MediatR;
using Microsoft.Extensions.Logging;
using System;
using System.Threading;
using System.Threading.Tasks;

namespace EPM.Application.Commands.Indicator
{
   

    public record DeleteIndicatorCommand(
        Guid Id,
        string? Title = null
    ) : IRequest<Result<bool>>;

    public class DeleteIndicatorCommandHandler
        : IRequestHandler<DeleteIndicatorCommand, Result<bool>>
    {
        private readonly IIndicatorCommandService _service;
        private readonly ILogger<DeleteIndicatorCommandHandler> _logger;

        public DeleteIndicatorCommandHandler(
            IIndicatorCommandService service,
            ILogger<DeleteIndicatorCommandHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<Result<bool>> Handle(
            DeleteIndicatorCommand command,
            CancellationToken cancellationToken)
        {
            try
            {
                _logger.LogInformation("Deleting Indicator: {Title}", command.Title);

                await _service.DeleteAsync(command);
                await _service.SaveAsync();

                _logger.LogInformation("Indicator deleted: {Id}", command.Id);
                return Result<bool>.Ok(true);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to delete Indicator: {Id} - {Title}", command.Id, command.Title);
                return Result<bool>.Fail(ex.Message);
            }
        }
    }
}