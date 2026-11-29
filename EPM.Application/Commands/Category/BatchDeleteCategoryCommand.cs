using Core.Application.Helper;
using Core.Shared.Results;
using EPM.Application.Abstractions.Category;
using MediatR;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace EPM.Application.Commands.Category
{
    public record BatchDeleteCategoryCommand(List<DeleteCategoryCommand> Commands)
        : IRequest<BatchResult<bool>>;

    public class BatchDeleteCategoryCommandHandler
        : IRequestHandler<BatchDeleteCategoryCommand, BatchResult<bool>>
    {
        private readonly ICategoryCommandService _service;
        private readonly ILogger<BatchDeleteCategoryCommandHandler> _logger;

        public BatchDeleteCategoryCommandHandler(
            ICategoryCommandService service,
            ILogger<BatchDeleteCategoryCommandHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<BatchResult<bool>> Handle(
            BatchDeleteCategoryCommand request,
            CancellationToken cancellationToken)
        {
            var successMessages = new List<string>();
            var errors = new List<string>();
            var itemResults = new Dictionary<string, bool>();
            var itemErrors = new Dictionary<string, string>();

            try
            {
                foreach (var command in request.Commands)
                {
                    var idKey = command.Id.ToString();
                    try
                    {
                        await _service.DeleteAsync(command.Id);
                        itemResults[idKey] = true;
                        successMessages.Add(
                            $"{IconInTextHelper.IconDelete} دسته‌بندی '{command.Title}' با موفقیت حذف شد.");
                    }
                    catch (Exception ex)
                    {
                        itemResults[idKey] = false;
                        itemErrors[idKey] = ex.Message;
                        errors.Add(
                            $"{IconInTextHelper.IconError} حذف دسته‌بندی '{command.Title}' ناموفق بود: {ex.Message}");
                    }
                }

                await _service.SaveAsync();

                _logger.LogInformation(
                    "Batch delete completed. Success: {SuccessCount}, Errors: {ErrorCount}",
                    successMessages.Count, errors.Count);

                if (errors.Count == 0)
                {
                    return new BatchResult<bool>(
                        Succeeded: true,
                        SuccessMessages: successMessages,
                        Status: BatchStatus.AllSucceeded,
                        ItemResults: itemResults);
                }

                if (itemResults.Values.All(v => !v))
                {
                    return new BatchResult<bool>(
                        Succeeded: false,
                        Errors: errors,
                        Status: BatchStatus.AllFailed,
                        ItemResults: itemResults,
                        ItemErrors: itemErrors);
                }

                return new BatchResult<bool>(
                    Succeeded: true,
                    SuccessMessages: successMessages,
                    Errors: errors,
                    Status: BatchStatus.PartialSuccess,
                    ItemResults: itemResults,
                    ItemErrors: itemErrors);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Critical failure during batch delete.");
                return BatchResult<bool>.Fail(ex.Message);
            }
        }
    }
}