using Core.Application.Abstractions;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Shared.DTOs;
using EPM.Application.Abstractions.IndicatorCategories;
using EPM.Domain.Entities;
using EPM.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Services;

namespace EPM.Infrastructure.Services.IndicatorCategories;

public class IndicatorCategoryService
    : AssociationServiceBase<EpmDbContext, IndicatorCategory, Indicator, Category, Guid, Guid>,
      IIndicatorCategoryService
{
    private readonly IRepository<EpmDbContext, MapItem, Guid> _mapItems;

    public IndicatorCategoryService(
        IRepository<EpmDbContext, IndicatorCategory, Guid> repository,
        IUnitOfWork<EpmDbContext> unitOfWork,
        ICachePublicService cache,
        IRepository<EpmDbContext, MapItem, Guid> mapItems,
        ILogger<IndicatorCategoryService> logger)
        : base(repository, unitOfWork, cache, logger)
    {
        _mapItems = mapItems;
    }

    protected override string CacheKeyPrefix => "epm:indicatorcategory";
    protected override string[] CacheKeyPatterns => new[]
    {
        "epm:indicatorcategory:*",
        "epm:indicator:*",
        "epm:category:*"
    };

    protected override async Task<IReadOnlyList<IndicatorCategory>> GetExistingAsync(Guid leftId, CancellationToken ct)
    {
        var q = await Repository.AsQueryable();
        return await q.Where(x => x.FkIndicatorId == leftId && !x.IsRemove).ToListAsync(ct);
    }

    protected override IndicatorCategory CreateAssociation(Guid leftId, Guid rightId, string? description)
        => new() { FkIndicatorId = leftId, FkCategoryId = rightId, Description = description };

    protected override bool ApplyMetadata(IndicatorCategory assoc, string? description)
    {
        if (string.Equals(assoc.Description, description, StringComparison.Ordinal)) return false;
        assoc.Description = description;
        return true;
    }

    protected override async Task OnAssociationRemovedAsync(IndicatorCategory assoc, CancellationToken ct)
    {
        var q = await _mapItems.AsQueryable();
        var orphans = await q.Where(x => x.FkIndicatorCategoryId == assoc.Id && !x.IsRemove).ToListAsync(ct);
        foreach (var item in orphans)
        {
            await item.SetIsRemove(true);
            await _mapItems.UpdateAsync(item);
        }
    }

    protected override async Task<IReadOnlyList<SelectionListDto>> ProjectRightsAsync(Guid leftId, CancellationToken ct)
    {
        var q = await Repository.AsQueryable();
        var list = await q.Where(x => x.FkIndicatorId == leftId && !x.IsRemove)
            .Include(x => x.FkCategory).ToListAsync(ct);
        return list.Select(a => new SelectionListDto(a.FkCategoryId.ToString(), a.FkCategory.Title ?? string.Empty)).ToList();
    }

    protected override async Task<IReadOnlyList<SelectionListDto>> ProjectLeftsAsync(Guid rightId, CancellationToken ct)
    {
        var q = await Repository.AsQueryable();
        var list = await q.Where(x => x.FkCategoryId == rightId && !x.IsRemove)
            .Include(x => x.FkIndicator).ToListAsync(ct);
        return list.Select(a => new SelectionListDto(a.FkIndicatorId.ToString(), a.FkIndicator.Title ?? string.Empty)).ToList();
    }

    public override async Task<Dictionary<Guid, IReadOnlyList<SelectionListDto>>> GetRightsBatchAsync(
    IReadOnlyList<Guid> leftIds, CancellationToken ct = default)
    {
        if (leftIds == null || leftIds.Count == 0) return new();

        var q = await Repository.AsQueryable();
        var rows = await q
            .Where(x => leftIds.Contains(x.FkIndicatorId) && !x.IsRemove)
            .Include(x => x.FkCategory)
            .ToListAsync(ct);

        return rows
            .GroupBy(x => x.FkIndicatorId)
            .ToDictionary(
                g => g.Key,
                g => (IReadOnlyList<SelectionListDto>)g
                    .Select(a => new SelectionListDto(
                        a.FkCategoryId.ToString(),
                        a.FkCategory.Title ?? string.Empty))
                    .ToList());
    }
}