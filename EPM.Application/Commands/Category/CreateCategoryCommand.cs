using Core.Shared.Results;
using EPM.Application.Abstractions.Category;
using EPM.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace EPM.Application.Commands.Category
{
    public record CreateCategoryCommand(
        string Code,
        string Title,
        CategoryType? Type,
        string? ParentId,        // ← از Guid? به string? تغییر کرد
        int? OrderNum,
        string? Description,
        string? ClientTempId = null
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
                // ─── resolve کردن ParentId ───
                // در ایجاد تک‌رکورد فقط GUID واقعی مجاز است (چون tempId از قبل وجود ندارد).
                Guid? resolvedParentId = null;
                if (!string.IsNullOrWhiteSpace(request.ParentId))
                {
                    if (!Guid.TryParse(request.ParentId, out var parsed))
                    {
                        return Result<Guid>.Fail(
                            $"ParentId نامعتبر است: '{request.ParentId}'. " +
                            "در ایجاد تک‌رکورد فقط شناسه واقعی مجاز است.");
                    }
                    resolvedParentId = parsed;
                }

                _logger.LogInformation("Creating Category: {Title}", request.Title);

                Guid id = await _service.CreateAsync(
                    request.Code,
                    request.Title,
                    request.Type,
                    resolvedParentId,
                    request.OrderNum,
                    request.Description);

                await _service.SaveAsync();

                _logger.LogInformation("Category created: {Id} ({Title})", id, request.Title);

                return Result<Guid>.Ok(id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to create Category: {Title}", request.Title);
                return Result<Guid>.Fail(ex.Message);
            }
        }
    }
}