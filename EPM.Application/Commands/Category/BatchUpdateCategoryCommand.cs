using Core.Application.Helper;
using Core.Domain.Common;
using Core.Shared.Enums.HR;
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
    public record BatchUpdateCategoryCommand(List<UpdateCategoryCommand> Categories)
       : IRequest<BatchResult>;


    public class BatchUpdateCategoryCommandHandler
        : IRequestHandler<BatchUpdateCategoryCommand, BatchResult>
    {
        private readonly ICategoryCommandService _service;
        private readonly ILogger<BatchUpdateCategoryCommand> _logger;


        public BatchUpdateCategoryCommandHandler( ICategoryCommandService service, ILogger<BatchUpdateCategoryCommand> logger)
        {
            _logger = logger;
            _service = service;
        }

        public async Task<BatchResult> Handle(BatchUpdateCategoryCommand request, CancellationToken cancellationToken)
        {

            var successMessages = new List<string>();
            var errors = new List<string>();

            try
            {
                foreach (var command in request.Categories)
                {
                    try
                    {
                        string successMessage = $"{IconInTextHelper.IconUpdate} برای دسته بندی با کد '{command.Code.Value}' ";

                        bool hasChange = await _service.UpdateAsync(
                         command.Id,
                         command.Code,
                         command.Title,
                         command.Type,
                         command.ParentId,
                         command.OrderNum,
                         command.Description
                         
                         );
                        Guid CategoryId = command.Id;
                        if (hasChange)
                        {
                            successMessage = $"{successMessage} اطلاعات مربوط با موفقیت بروزرسانی شد.";                        
                            successMessages.Add(successMessage);
                        }
                    }
                    catch (Exception ex)
                    {
                        errors.Add($"{IconInTextHelper.IconError} بروزرسانی اطلاعات دسته بندی   '{command.Code.Value}' با خطا مواجه شد!!!: {ex.Message}");
                    }
                }

                await _service.SaveAsync();

                _logger.LogInformation(
               "Batch update completed. SuccessCount: {SuccessCount}, ErrorCount: {ErrorCount}",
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
