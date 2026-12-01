using Core.Application.Helper;
using Core.Shared.Results;
using EPM.Application.Abstractions.Indicator;
using MediatR;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

namespace EPM.Application.Commands.Indicator
{
    public record BatchUpdateIndicatorCommand(List<UpdateIndicatorCommand> Commands)
        : IRequest<BatchResult<bool>>;   

    public class BatchUpdateIndicatorCommandHandler
        : IRequestHandler<BatchUpdateIndicatorCommand, BatchResult<bool>>
    {
        private readonly IIndicatorCommandService _service;
        private readonly ILogger<BatchUpdateIndicatorCommandHandler> _logger;

        public BatchUpdateIndicatorCommandHandler(
            IIndicatorCommandService service,
            ILogger<BatchUpdateIndicatorCommandHandler> logger)
        {
            _service = service;
            _logger = logger;
        }

        public async Task<BatchResult<bool>> Handle(
            BatchUpdateIndicatorCommand request,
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
                            command.Manuality,
                            command.Period,
                            command.Measure,
                            command.Desirability,
                            command.LkpForm,
                            command.Formula,
                            command.Description,
                            command.EffectiveFrom,
                            command.EffectiveTo,
                            command.IsCurrent);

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