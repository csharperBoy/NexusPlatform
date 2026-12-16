using Core.Application.Abstractions;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.Abstractions.IndicatorCategories;
using EPM.Application.DTOs.Categories;
using EPM.Application.DTOs.Indicators;
using EPM.Domain.Entities;
using EPM.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Services;

namespace EPM.Infrastructure.Services.IndicatorCategories;

public class IndicatorCategoryService
    : AssociationServiceBase<EpmDbContext, IndicatorCategory, Indicator, Category, Guid, Guid, IndicatorDto, CategoryDto>,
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

    protected override async Task<IReadOnlyList<IndicatorCategory>> GetExistingByRightAsync(Guid rightId, CancellationToken ct)
    {
        var q = await Repository.AsQueryable();
        return await q.Where(x => x.FkCategoryId == rightId && !x.IsRemove).ToListAsync(ct);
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
        return list
            .Select(a => new SelectionListDto(a.FkCategoryId.ToString(), a.FkCategory.Title ?? string.Empty))
            .ToList();
    }

    protected override async Task<IReadOnlyList<SelectionListDto>> ProjectLeftsAsync(Guid rightId, CancellationToken ct)
    {
        var q = await Repository.AsQueryable();
        var list = await q.Where(x => x.FkCategoryId == rightId && !x.IsRemove)
            .Include(x => x.FkIndicator).ToListAsync(ct);
        return list
            .Select(a => new SelectionListDto(a.FkIndicatorId.ToString(), a.FkIndicator.Title ?? string.Empty))
            .ToList();
    }

    protected override CategoryDto MapRightToDto(Category entity) => new()
    {
        Id = entity.Id,
        Type = entity.Type,
        ParentId = entity.ParentId,
        Code = entity.Code,
        Title = entity.Title,
        OrderNum = entity.OrderNum,
        Description = entity.Description,
        Permissions = new RecordPermissions(true, true, null),
    };

    protected override IndicatorDto MapLeftToDto(Indicator entity) => new()
    {
        Id = entity.Id,
        Type = entity.Type,
        Code = entity.Code,
        Title = entity.Title,
        Description = entity.Description,
        Desirability = entity.Desirability,
        IsCurrent = entity.IsCurrent,
        EffectiveFrom = entity.EffectiveFrom,
        EffectiveTo = entity.EffectiveTo,
        Formula = entity.Formula,
        LkpForm = entity.LkpForm,
        Manuality = entity.Manuality,
        Measure = entity.Measure,
        Period = entity.Period,
        Permissions = new RecordPermissions(true, true, null),
    };

    public override async Task<IReadOnlyList<CategoryDto>> GetRightsFullAsync(
        Guid leftId, CancellationToken ct = default)
    {
        var q = await Repository.AsQueryable();
        var list = await q
            .Where(x => x.FkIndicatorId == leftId && !x.IsRemove)
            .Include(x => x.FkCategory)
            .Select(x => x.FkCategory)
            .ToListAsync(ct);

        return list.Select(MapRightToDto).ToList();
    }

    public override async Task<IReadOnlyList<IndicatorDto>> GetLeftsFullAsync(
        Guid rightId, CancellationToken ct = default)
    {
        var q = await Repository.AsQueryable();
        var list = await q
            .Where(x => x.FkCategoryId == rightId && !x.IsRemove)
            .Include(x => x.FkIndicator)
            .Select(x => x.FkIndicator)
            .ToListAsync(ct);

        return list.Select(MapLeftToDto).ToList();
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

    public override async Task<Dictionary<Guid, IReadOnlyList<SelectionListDto>>> GetLeftsBatchAsync(
        IReadOnlyList<Guid> rightIds, CancellationToken ct = default)
    {
        if (rightIds == null || rightIds.Count == 0) return new();

        var q = await Repository.AsQueryable();
        var rows = await q
            .Where(x => rightIds.Contains(x.FkCategoryId) && !x.IsRemove)
            .Include(x => x.FkIndicator)
            .ToListAsync(ct);

        return rows
            .GroupBy(x => x.FkCategoryId)
            .ToDictionary(
                g => g.Key,
                g => (IReadOnlyList<SelectionListDto>)g
                    .Select(a => new SelectionListDto(
                        a.FkIndicatorId.ToString(),
                        a.FkIndicator.Title ?? string.Empty))
                    .ToList());
    }
}