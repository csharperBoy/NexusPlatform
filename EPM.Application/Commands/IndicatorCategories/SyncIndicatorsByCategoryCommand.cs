using EPM.Application.Abstractions.IndicatorCategories;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Commands;
using Template.Application.Common.DTOs;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.IndicatorCategories;

public record SyncIndicatorsByCategoryCommand : SyncLeftsCommand<Guid, Guid>
{
    public override Guid RightId { get; init; }
    public override IReadOnlyList<SyncItem<Guid>> Items { get; init; } = Array.Empty<SyncItem<Guid>>();

    public SyncIndicatorsByCategoryCommand() { }
    public SyncIndicatorsByCategoryCommand(Guid rightId, IReadOnlyList<SyncItem<Guid>> items)
    {
        RightId = rightId;
        Items = items;
    }
}

public class SyncIndicatorsByCategoryCommandHandler
    : SyncLeftsCommandHandler<SyncIndicatorsByCategoryCommand, Indicator, Category, Guid, Guid>
{
    public SyncIndicatorsByCategoryCommandHandler(
        IIndicatorCategoryService service,
        ILogger<SyncIndicatorsByCategoryCommandHandler> logger) : base(service, logger) { }
}