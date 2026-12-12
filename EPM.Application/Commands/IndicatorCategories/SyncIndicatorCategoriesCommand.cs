using EPM.Application.Abstractions.IndicatorCategories;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.DTOs;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.IndicatorCategories;

public record SyncIndicatorCategoriesCommand(Guid LeftId, IReadOnlyList<SyncItem<Guid>> Items)
    : SyncCommand<Guid, Guid>(LeftId, Items);

public class SyncIndicatorCategoriesCommandHandler
    : SyncCommandHandler<SyncIndicatorCategoriesCommand, Indicator, Category, Guid, Guid>
{
    public SyncIndicatorCategoriesCommandHandler(
        IIndicatorCategoryService service,
        ILogger<SyncIndicatorCategoriesCommandHandler> logger) : base(service, logger) { }
}