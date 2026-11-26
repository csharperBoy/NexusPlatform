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
    public record BatchCreateCategoryCommand(List<CreateCategoryCommand> Categories)
       : IRequest<BatchResult>;


    public class BatchCreateCategoryCommandHandler
        : IRequestHandler<BatchCreateCategoryCommand, BatchResult>
    {
        private readonly ICategoryCommandService _service;
        private readonly ILogger<BatchCreateCategoryCommand> _logger;


        public BatchCreateCategoryCommandHandler(ICategoryCommandService service, ILogger<BatchCreateCategoryCommand> logger)
        {
            _logger = logger;
            _service = service;
        }

        public async Task<BatchResult> Handle(BatchCreateCategoryCommand request, CancellationToken cancellationToken)
        {

            var successMessages = new List<string>();
            var errors = new List<string>();

            try
            {
                foreach (var command in request.Categories)
                {
                    try
                    {
                        string successMessage = $"{IconInTextHelper.IconAdd} برای دسته بندی '{command.Title}' - '{command.Code}' ";

                        Guid newId = await _service.CreateAsync(
                         command.Code,
                         command.Title,
                         command.Type,
                         command.ParentId,
                         command.OrderNum,
                         command.Description

                         );
                        successMessage = $"{successMessage} اطلاعات با موفقیت ثبت شد.";
                        successMessages.Add(successMessage);
                    }
                    catch (Exception ex)
                    {
                        errors.Add($"{IconInTextHelper.IconError} ثبت اطلاعات دسته بندی   '{command.Title}' - '{command.Code}' با خطا مواجه شد!!!: {ex.Message}");
                    }
                }

                await _service.SaveAsync();

                _logger.LogInformation(
               "Batch create completed. SuccessCount: {SuccessCount}, ErrorCount: {ErrorCount}",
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
