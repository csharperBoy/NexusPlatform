using Core.Application.Helper;
using Core.Shared.Results;
using EPM.Application.Abstractions.Indicator;
using MediatR;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace EPM.Application.Commands.Indicator
{
    public record BatchDeleteIndicatorCommand(List<DeleteIndicatorCommand> Commands)
        : IRequest<BatchResult<bool>>;

    public class BatchDeleteIndicatorCommandHandler
        : IRequestHandler<BatchDeleteIndicatorCommand, BatchResult<bool>>
    {
        private readonly IIndicatorCommandService _service;
        private readonly ILogger<BatchDeleteIndicatorCommandHandler> _logger;

        public BatchDeleteIndicatorCommandHandler(
            IIndicatorCommandService service,
            ILogger<BatchDeleteIndicatorCommandHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<BatchResult<bool>> Handle(
            BatchDeleteIndicatorCommand request,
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