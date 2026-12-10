using EPM.Application.Common.Handlers;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Category;

public record BatchUpdateCategoryCommand(List<UpdateCategoryCommand> Commands)
    : BatchUpdateCommand<Guid, UpdateCategoryCommand>(Commands);

public class BatchUpdateCategoryCommandHandler
    : BatchUpdateCommandHandler<BatchUpdateCategoryCommand, UpdateCategoryCommand, Category, Guid, CreateCategoryCommand>
{
    public BatchUpdateCategoryCommandHandler(
        IFlatCommandService<Category, Guid, CreateCategoryCommand, UpdateCategoryCommand> service,
        ILogger<BatchUpdateCategoryCommandHandler> logger) : base(service, logger) { }
}