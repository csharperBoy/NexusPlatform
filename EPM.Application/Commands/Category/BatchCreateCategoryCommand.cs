using Core.Application.Helper;
using Core.Shared.Results;
using EPM.Application.Abstractions.Category;
using MediatR;
using Microsoft.Extensions.Logging;

namespace EPM.Application.Commands.Category
{
    public record BatchCreateCategoryCommand(List<CreateCategoryCommand> Commands)
        : IRequest<BatchResult<string>>;   // ← از BatchResult به BatchResult<string>

    public class BatchCreateCategoryCommandHandler
        : IRequestHandler<BatchCreateCategoryCommand, BatchResult<string>>
    {
        private readonly ICategoryCommandService _service;
        private readonly ILogger<BatchCreateCategoryCommandHandler> _logger;

        public BatchCreateCategoryCommandHandler(
            ICategoryCommandService service,
            ILogger<BatchCreateCategoryCommandHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<BatchResult<string>> Handle(
            BatchCreateCategoryCommand request,
            CancellationToken cancellationToken)
        {
            var successMessages = new List<string>();
            var errors = new List<string>();
            var itemResults = new Dictionary<string, string>(StringComparer.Ordinal); // tempId → realId
            var itemErrors = new Dictionary<string, string>(StringComparer.Ordinal); // tempId → error
            var tempToReal = new Dictionary<string, Guid>(StringComparer.Ordinal);    // tempId → Guid

            try
            {
                foreach (var command in request.Commands)
                {
                    var tempKey = command.ClientTempId ?? string.Empty;

                    // ─── resolve ParentId ───
                    Guid? resolvedParentId = null;
                    if (!string.IsNullOrWhiteSpace(command.ParentId))
                    {
                        if (Guid.TryParse(command.ParentId, out var realGuid))
                        {
                            resolvedParentId = realGuid;
                        }
                        else if (tempToReal.TryGetValue(command.ParentId, out var mappedGuid))
                        {
                            resolvedParentId = mappedGuid;
                        }
                        else
                        {
                            var warn =
                                $"والد '{command.ParentId}' یافت نشد — آیتم به ریشه منتقل می‌شود.";
                            errors.Add(
                                $"{IconInTextHelper.IconError} ثبت '{command.Title}' - '{command.Code}': {warn}");
                            if (!string.IsNullOrEmpty(tempKey))
                                itemErrors[tempKey] = warn;
                            resolvedParentId = null;
                        }
                    }

                    try
                    {
                        Guid newId = await _service.CreateAsync(
                            command.Code,
                            command.Title,
                            command.Type,
                            resolvedParentId,
                            command.OrderNum,
                            command.Description);

                        if (!string.IsNullOrEmpty(tempKey))
                        {
                            tempToReal[tempKey] = newId;
                            itemResults[tempKey] = newId.ToString();
                        }

                        successMessages.Add(
                            $"{IconInTextHelper.IconAdd} برای دسته بندی '{command.Title}' - '{command.Code}' اطلاعات با موفقیت ثبت شد.");
                    }
                    catch (Exception ex)
                    {
                        errors.Add(
                            $"{IconInTextHelper.IconError} ثبت اطلاعات دسته بندی '{command.Title}' - '{command.Code}' با خطا مواجه شد!!!: {ex.Message}");
                        if (!string.IsNullOrEmpty(tempKey))
                            itemErrors[tempKey] = ex.Message;
                    }
                }

                await _service.SaveAsync();

                _logger.LogInformation(
                    "Batch create completed. SuccessCount: {SuccessCount}, ErrorCount: {ErrorCount}",
                    successMessages.Count, errors.Count);

                var status =
                    errors.Count == 0 ? BatchStatus.AllSucceeded
                    : itemResults.Count == 0 ? BatchStatus.AllFailed
                    : BatchStatus.PartialSuccess;

                return new BatchResult<string>(
                    Succeeded: errors.Count == 0 || itemResults.Count > 0,
                    SuccessMessages: successMessages,
                    Errors: errors,
                    Status: status,
                    ItemResults: itemResults,
                    ItemErrors: itemErrors);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Critical failure during batch create.");
                return BatchResult<string>.Fail(ex.Message);
            }
        }
    }
}