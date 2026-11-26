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
        Optional<byte?> OrderNum,
        Optional<string?> Description
    ) : IRequest<Result<Guid>>;

    public class UpdateCategoryCommandHandler
        : IRequestHandler<UpdateCategoryCommand, Result<Guid>>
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

        public async Task<Result<Guid>> Handle(
            UpdateCategoryCommand request,
            CancellationToken cancellationToken)
        {
            try
            {
                _logger.LogInformation(
                    "Updating Category: {Id}", request.Id);

                var id = await _service.UpdateAsync(
                    request.Id,
                    request.Code,
                    request.Title,
                    request.Type,
                    request.ParentId,
                    request.OrderNum,
                    request.Description
                    );

                await _service.SaveAsync();

                return Result<Guid>.Ok(id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex,
                    "Failed to update Category: {Id}", request.Id);
                return Result<Guid>.Fail(ex.Message);
            }
        }
    }
}