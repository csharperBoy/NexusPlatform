using Core.Domain.Common;
using Core.Shared.Results;
using EPM.Application.Abstractions.Category;
using EPM.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace EPM.Application.Commands.Category
{
    public record UpdateCategoryCommand(
        Guid Id,
        Optional<string> Code,
        Optional<string> Title,
        Optional<CategoryType> Type,
        Optional<Guid?> ParentId,
        Optional<int?> OrderNum,
        Optional<string?> Description
    ) : IRequest<Result<bool>>;

    public class UpdateCategoryCommandHandler
        : IRequestHandler<UpdateCategoryCommand, Result<bool>>
    {
        private readonly ICategoryCommandService _service;
        private readonly ILogger<UpdateCategoryCommandHandler> _logger;

        public UpdateCategoryCommandHandler(
            ICategoryCommandService service,
            ILogger<UpdateCategoryCommandHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<Result<bool>> Handle(
            UpdateCategoryCommand command,
            CancellationToken cancellationToken)
        {
            try
            {
                _logger.LogInformation(
                    "Updating Category: {Id}", command.Id);

                await _service.UpdateAsync(command);

                await _service.SaveAsync();

                return Result<bool>.Ok(true);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex,
                    "Failed to update Category: {Id}", command.Id);
                return Result<bool>.Fail(ex.Message);
            }
        }
    }
}