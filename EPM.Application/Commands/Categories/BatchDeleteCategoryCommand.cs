
using EPM.Application.Abstractions.Categories;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Categories;

public record BatchDeleteCategoryCommand(List<DeleteCategoryCommand> Commands)
    : BatchDeleteCommand<Guid, DeleteCategoryCommand>(Commands);

public class BatchDeleteCategoryCommandHandler
    : BatchDeleteCommandHandler<BatchDeleteCategoryCommand, DeleteCategoryCommand, Category, Guid, CreateCategoryCommand, UpdateCategoryCommand>
{
    public BatchDeleteCategoryCommandHandler(
        ICategoryService service,
        ILogger<BatchDeleteCategoryCommandHandler> logger) : base(service, logger) { }
}