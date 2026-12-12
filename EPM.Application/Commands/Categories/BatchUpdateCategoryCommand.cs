
using EPM.Application.Abstractions.Categories;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Categories;

public record BatchUpdateCategoryCommand(List<UpdateCategoryCommand> Commands)
    : BatchUpdateCommand<Guid, UpdateCategoryCommand>(Commands);

public class BatchUpdateCategoryCommandHandler
    : BatchUpdateCommandHandler<BatchUpdateCategoryCommand, UpdateCategoryCommand, Category, Guid, CreateCategoryCommand>
{
    public BatchUpdateCategoryCommandHandler(
        ICategoryService service,
        ILogger<BatchUpdateCategoryCommandHandler> logger) : base(service, logger) { }
}