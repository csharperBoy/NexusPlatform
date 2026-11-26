using Core.Application.Helper;
using Core.Shared.Results;
using EPM.Application.Abstractions.Category;
using MediatR;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace EPM.Application.Commands.Category
{
    public record BatchDeleteCategoryCommand(List<DeleteCategoryCommand> Categories)
       : IRequest<BatchResult>;


    public class BatchDeleteCategoryCommandHandler
        : IRequestHandler<BatchDeleteCategoryCommand, BatchResult>
    {
        private readonly ICategoryCommandService _service;
        private readonly ILogger<BatchDeleteCategoryCommand> _logger;


        public BatchDeleteCategoryCommandHandler(ICategoryCommandService service, ILogger<BatchDeleteCategoryCommand> logger)
        {
            _logger = logger;
            _service = service;
        }

        public async Task<BatchResult> Handle(BatchDeleteCategoryCommand request, CancellationToken cancellationToken)
        {

            var successMessages = new List<string>();
            var errors = new List<string>();

            try
            {
                foreach (var command in request.Categories)
                {
                    try
                    {
                        string successMessage = $"{IconInTextHelper.IconAdd} دسته بندی '{command.Title}' ";

                        await _service.DeleteAsync(command.Id);

                        successMessage = $"{successMessage} با موفقیت حذف شد.";
                        successMessages.Add(successMessage);
                    }
                    catch (Exception ex)
                    {
                        errors.Add($"{IconInTextHelper.IconError} حذف دسته بندی   '{command.Title}' با خطا مواجه شد!!!: {ex.Message}");
                    }
                }

                await _service.SaveAsync();

                _logger.LogInformation(
               "Batch Delete completed. SuccessCount: {SuccessCount}, ErrorCount: {ErrorCount}",
               successMessages.Count, errors.Count);

                return new BatchResult(
                           succeeded: true,
                           successMessages: successMessages,
                           errors: errors
                       );
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Critical failure during batch update.");
                return BatchResult.Fail(ex.Message);
            }
        }
    }
}
