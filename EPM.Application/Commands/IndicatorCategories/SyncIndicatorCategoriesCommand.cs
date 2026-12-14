using EPM.Application.Abstractions.IndicatorCategories;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.DTOs;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.IndicatorCategories;

public record SyncIndicatorCategoriesCommand : SyncCommand<Guid, Guid>
{
    public override Guid LeftId { get; init; }
    public override IReadOnlyList<SyncItem<Guid>> Items { get; init; }
        = new List<SyncItem<Guid>>();

    public SyncIndicatorCategoriesCommand() { }
    public SyncIndicatorCategoriesCommand(Guid leftId, IReadOnlyList<SyncItem<Guid>> items)
    {
        LeftId = leftId;
        Items = items;
    }
}

public class SyncIndicatorCategoriesCommandHandler
    : SyncCommandHandler<SyncIndicatorCategoriesCommand, Indicator, Category, Guid, Guid>
{
    public SyncIndicatorCategoriesCommandHandler(
        IIndicatorCategoryService service,
        ILogger<SyncIndicatorCategoriesCommandHandler> logger) : base(service, logger) { }
}