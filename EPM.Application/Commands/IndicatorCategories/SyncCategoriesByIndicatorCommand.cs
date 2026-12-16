using EPM.Application.Abstractions.IndicatorCategories;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.DTOs;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.IndicatorCategories;

public record SyncCategoriesByIndicatorCommand : SyncRightsCommand<Guid, Guid>
{
    public override Guid LeftId { get; init; }
    public override IReadOnlyList<SyncItem<Guid>> Items { get; init; }
        = new List<SyncItem<Guid>>();

    public SyncCategoriesByIndicatorCommand() { }
    public SyncCategoriesByIndicatorCommand(Guid leftId, IReadOnlyList<SyncItem<Guid>> items)
    {
        LeftId = leftId;
        Items = items;
    }
}

public class SyncCategoriesByIndicatorCommandHandler
    : SyncRightsCommandHandler<SyncCategoriesByIndicatorCommand, Indicator, Category, Guid, Guid>
{
    public SyncCategoriesByIndicatorCommandHandler(
        IIndicatorCategoryService service,
        ILogger<SyncCategoriesByIndicatorCommandHandler> logger) : base(service, logger) { }
}