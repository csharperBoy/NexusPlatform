using Core.Shared.Results;
using EPM.Application.Abstractions.Indicator;
using MediatR;
using Microsoft.Extensions.Logging;
using System;
using System.Threading;
using System.Threading.Tasks;

namespace EPM.Application.Commands.Indicator
{
    public enum DeleteMode
    {
        Restrict,
        Cascade,
        PromoteChildren
    }

    public record DeleteIndicatorCommand(
        Guid Id,
        string? Title = null,
        DeleteMode Mode = DeleteMode.Restrict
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
            DeleteIndicatorCommand request,
            CancellationToken cancellationToken)
        {
            try
            {
                _logger.LogInformation("Deleting Indicator: {Title}", request.Title);

                await _service.DeleteAsync(request.Id);
                await _service.SaveAsync();

                _logger.LogInformation("Indicator deleted: {Id}", request.Id);
                return Result<bool>.Ok(true);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to delete Indicator: {Id} - {Title}", request.Id, request.Title);
                return Result<bool>.Fail(ex.Message);
            }
        }
    }
}