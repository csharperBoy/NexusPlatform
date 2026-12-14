using Core.Domain.Common;
using EPM.Application.Abstractions.Categories;
using EPM.Domain.Entities;
using EPM.Domain.Enums;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Categories;

public record UpdateCategoryCommand(
    Guid Id,
    Optional<string> Code,
    Optional<string> Title,
    Optional<CategoryType> Type,
    Optional<Guid?> ParentId,
    Optional<int?> OrderNum,
    Optional<string?> Description
) : UpdateCommand<Guid>
{
    public override UpdateCommand<Guid> WithId(Guid id) => this with { Id = id };
}
public class UpdateCategoryCommandHandler
    : UpdateCommandHandler<UpdateCategoryCommand, Category, Guid, CreateCategoryCommand>
{
    public UpdateCategoryCommandHandler(
        ICategoryService service,
        ILogger<UpdateCategoryCommandHandler> logger) : base(service, logger) { }
}