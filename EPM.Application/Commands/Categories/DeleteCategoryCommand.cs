using EPM.Application.Abstractions.Categories;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using System.Text.Json.Serialization;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Categories;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum DeleteMode { Restrict, Cascade, PromoteChildren }

public record DeleteCategoryCommand(
    Guid Id,
    string? Title = null,
    DeleteMode Mode = DeleteMode.Restrict
) : DeleteCommand<Guid>
{
    public override DeleteCommand<Guid> WithId(Guid id) => this with { Id = id };
}

public class DeleteCategoryCommandHandler
    : DeleteCommandHandler<DeleteCategoryCommand, Category, Guid, CreateCategoryCommand, UpdateCategoryCommand>
{
    public DeleteCategoryCommandHandler(
        ICategoryService service,
        ILogger<DeleteCategoryCommandHandler> logger) : base(service, logger) { }
}