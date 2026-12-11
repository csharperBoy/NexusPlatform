using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Categories;

public record BatchCreateCategoryCommand(List<CreateCategoryCommand> Commands)
    : BatchCreateCommand<Guid, CreateCategoryCommand>(Commands);

/// <summary>
/// کد تکراری "tempId → realId resolution" حالا در <see cref="BatchCreateTreeCommandHandler{...}"/> است.
/// این handler فقط ارث‌بری می‌کند و هیچ منطق خاصی ندارد.
/// </summary>
public class BatchCreateCategoryCommandHandler
    : BatchCreateTreeCommandHandler<BatchCreateCategoryCommand, CreateCategoryCommand, Category, Guid, UpdateCategoryCommand>
{
    public BatchCreateCategoryCommandHandler(
        IFlatCommandService<Category, Guid, CreateCategoryCommand, UpdateCategoryCommand> service,
        ILogger<BatchCreateCategoryCommandHandler> logger) : base(service, logger) { }

    protected override string DescribeCommand(CreateCategoryCommand cmd)
        => $"دسته‌بندی '{cmd.Title}' - '{cmd.Code}'";
}