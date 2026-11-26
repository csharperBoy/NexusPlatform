using Core.Shared.Results;
using EPM.Application.Abstractions.Category;
using EPM.Domain.Entities;
using EPM.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace EPM.Application.Commands.Category
{

    public record CreateCategoryCommand(
        string Code,
        string Title,
        CategoryType?    Type,
        Guid?   ParentId,
        byte?   OrderNum,
        string? Description

    ) : IRequest<Result<Guid>>;

    public class CreateCategoryCommandHandler
        : IRequestHandler<CreateCategoryCommand, Result<Guid>>
    {
        private readonly ICategoryCommandService _service;
        private readonly ILogger<CreateCategoryCommandHandler> _logger;

        public CreateCategoryCommandHandler(
            ICategoryCommandService service,
            ILogger<CreateCategoryCommandHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<Result<Guid>> Handle(
            CreateCategoryCommand request,
            CancellationToken cancellationToken)
        {
            try
            {
                _logger.LogInformation(
                    "Creating Category: {Title} ",
                    request.Title);

                Guid id = await _service.CreateAsync(
                    request.Code,
                    request.Title,
                    request.Type ?? CategoryType.a,
                    request.ParentId,
                    request.OrderNum,
                    request.Description                    
                    );

                await _service.SaveAsync();

                _logger.LogInformation(
                    "Category created: {Id} ({Title})", id, request.Title);

                return Result<Guid>.Ok(id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex,
                    "Failed to create Category: {Title}", request.Title);
                return Result<Guid>.Fail(ex.Message);
            }
        }
    }
}