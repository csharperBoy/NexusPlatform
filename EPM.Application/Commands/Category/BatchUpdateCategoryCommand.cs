using Core.Application.Helper;
using Core.Shared.Results;
using EPM.Application.Abstractions.Category;
using MediatR;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

namespace EPM.Application.Commands.Category
{
    public record BatchUpdateCategoryCommand(List<UpdateCategoryCommand> Commands)
        : IRequest<BatchResult<bool>>;   // ← ItemResults: id → true/false

    public class BatchUpdateCategoryCommandHandler
        : IRequestHandler<BatchUpdateCategoryCommand, BatchResult<bool>>
    {
        private readonly ICategoryCommandService _service;
        private readonly ILogger<BatchUpdateCategoryCommandHandler> _logger;

        public BatchUpdateCategoryCommandHandler(
            ICategoryCommandService service,
            ILogger<BatchUpdateCategoryCommandHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<BatchResult<bool>> Handle(
            BatchUpdateCategoryCommand request,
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
                        bool hasChange = await _service.UpdateAsync(
                            command.Id,
                            command.Code,
                            command.Title,
                            command.Type,
                            command.ParentId,
                            command.OrderNum,
                            command.Description);

                        itemResults[idKey] = true;

                        if (hasChange)
                        {
                            successMessages.Add(
                                $"{IconInTextHelper.IconUpdate} دسته‌بندی '{command.Code.Value}' با موفقیت بروزرسانی شد.");
                        }
                    }
                    catch (Exception ex)
                    {
                        itemResults[idKey] = false;
                        itemErrors[idKey] = ex.Message;
                        errors.Add(
                            $"{IconInTextHelper.IconError} بروزرسانی دسته‌بندی '{command.Code.Value}' ناموفق بود: {ex.Message}");
                    }
                }

                await _service.SaveAsync();

                _logger.LogInformation(
                    "Batch update completed. Success: {SuccessCount}, Errors: {ErrorCount}",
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
                _logger.LogError(ex, "Critical failure during batch update.");
                return BatchResult<bool>.Fail(ex.Message);
            }
        }
    }
}