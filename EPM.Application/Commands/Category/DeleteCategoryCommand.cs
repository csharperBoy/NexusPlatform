using Core.Shared.Results;
using EPM.Application.Abstractions.Category;
using MediatR;
using Microsoft.Extensions.Logging;
using System;
using System.Text.Json.Serialization;
using System.Threading;
using System.Threading.Tasks;

namespace EPM.Application.Commands.Category
{

    [JsonConverter(typeof(JsonStringEnumConverter))]
    public enum DeleteMode
    {
        Restrict,
        Cascade,
        PromoteChildren
    }

    public record DeleteCategoryCommand(
        Guid Id,
        string? Title = null,
        DeleteMode Mode = DeleteMode.Restrict
    ) : IRequest<Result<bool>>;

    public class DeleteCategoryCommandHandler
        : IRequestHandler<DeleteCategoryCommand, Result<bool>>
    {
        private readonly ICategoryCommandService _service;
        private readonly ILogger<DeleteCategoryCommandHandler> _logger;

        public DeleteCategoryCommandHandler(
            ICategoryCommandService service,
            ILogger<DeleteCategoryCommandHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<Result<bool>> Handle(
            DeleteCategoryCommand request,
            CancellationToken cancellationToken)
        {
            try
            {
                _logger.LogInformation("Deleting Category: {Title}", request.Title);

                await _service.DeleteAsync(request.Id);
                await _service.SaveAsync();

                _logger.LogInformation("Category deleted: {Id}", request.Id);
                return Result<bool>.Ok(true);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to delete Category: {Id} - {Title}", request.Id, request.Title);
                return Result<bool>.Fail(ex.Message);
            }
        }
    }
}