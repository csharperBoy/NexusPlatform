using Core.Shared.Results;
using EPM.Application.Abstractions;
using EPM.Application.Common.Handlers;
using EPM.Domain.Entities;
using EPM.Domain.Enums;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Category;

public record CreateCategoryCommand(
    string Code,
    string Title,
    CategoryType? Type,
    string? ParentId,
    int? OrderNum,
    string? Description,
    string? ClientTempId = null
) : CreateTreeCommand<Guid>
{
    public override string? GetParentRef() => ParentId;
    public override string? GetClientTempId() => ClientTempId;
    public override CreateTreeCommand<Guid> WithParentRef(string? parentRef)
        => this with { ParentId = parentRef };
}

public class CreateCategoryCommandHandler
    : CreateCommandHandler<CreateCategoryCommand, Category, Guid, UpdateCategoryCommand>
{
    public CreateCategoryCommandHandler(
        IFlatCommandService<Category, Guid, CreateCategoryCommand, UpdateCategoryCommand> service,
        ILogger<CreateCategoryCommandHandler> logger) : base(service, logger) { }

    public override async Task<Result<Guid>> Handle(CreateCategoryCommand cmd, CancellationToken ct)
    {
        // برای single-create فقط GUID واقعی مجاز است.
        if (!string.IsNullOrWhiteSpace(cmd.ParentId) && !Guid.TryParse(cmd.ParentId, out _))
            return Result<Guid>.Fail(
                $"ParentId نامعتبر است: '{cmd.ParentId}'. در ایجاد تک‌رکورد فقط شناسه واقعی مجاز است.");
        return await base.Handle(cmd, ct);
    }
}