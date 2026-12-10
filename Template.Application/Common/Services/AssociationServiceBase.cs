using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Core.Application.Abstractions;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.DTOs;
using Template.Application.Abstractions;
using Template.Application.Common.DTOs;
using Template.Domain.Abstractions;

namespace Template.Application.Common.Services;

public abstract class AssociationServiceBase<TDbContext, TAssociation, TLeft, TRight, TKey>
    : IAssociationSyncService<TLeft, TRight, TKey>,
      IAssociationQueryService<TLeft, TRight, TKey>
    where TDbContext : DbContext
    where TAssociation : BaseEntity, IAuditableEntity, ISoftRemovable,
                         IAssociationEntity<TLeft, TRight, TKey>
    where TLeft : class
    where TRight : class
    where TKey : IEquatable<TKey>
{
    protected readonly IRepository<TDbContext, TAssociation, TKey> Repository;
    protected readonly IUnitOfWork<TDbContext> UnitOfWork;
    protected readonly ICachePublicService Cache;
    protected readonly ILogger Logger;

    protected AssociationServiceBase(
        IRepository<TDbContext, TAssociation, TKey> repository,
        IUnitOfWork<TDbContext> unitOfWork,
        ICachePublicService cache,
        ILogger logger)
    {
        Repository = repository;
        UnitOfWork = unitOfWork;
        Cache = cache;
        Logger = logger;
    }

    // ===== Sync abstract =====
    protected abstract string[] CacheKeyPatterns { get; }
    protected abstract Task<IReadOnlyList<TAssociation>> GetExistingAsync(TKey leftId, CancellationToken ct);
    protected abstract TAssociation CreateAssociation(TKey leftId, TKey rightId, string? description);
    protected virtual bool ApplyMetadata(TAssociation assoc, string? description) => false;

    // ===== Sync hook =====
    protected virtual Task OnAssociationRemovedAsync(TAssociation assoc, CancellationToken ct)
        => Task.CompletedTask;

    // ===== Query abstract =====
    protected abstract string CacheKeyPrefix { get; }
    protected abstract Task<IReadOnlyList<SelectionListDto>> ProjectRightsAsync(TKey leftId, CancellationToken ct);
    protected abstract Task<IReadOnlyList<SelectionListDto>> ProjectLeftsAsync(TKey rightId, CancellationToken ct);

    // ===== Sync impl =====
    public virtual async Task<AssociationSyncResult<TKey>> SyncAsync(
        TKey leftId, IReadOnlyList<SyncItem<TKey>> items, CancellationToken ct = default)
    {
        var existing = await GetExistingAsync(leftId, ct);
        var existingById = existing.ToDictionary(x => x.GetRightId());
        var desiredIds = items.Select(x => x.Id).Distinct().ToHashSet();

        var added = new List<TKey>();
        var removed = new List<TKey>();
        var kept = new List<TKey>();

        // Remove (soft)
        foreach (var assoc in existing)
        {
            var rightId = assoc.GetRightId();
            if (!desiredIds.Contains(rightId))
            {
                await assoc.SetIsRemove(true);
                await Repository.UpdateAsync(assoc);
                await OnAssociationRemovedAsync(assoc, ct);
                removed.Add(rightId);
            }
        }

        // Add / Update metadata
        foreach (var item in items)
        {
            if (existingById.TryGetValue(item.Id, out var current))
            {
                if (ApplyMetadata(current, item.Description))
                {
                    current.Touch();
                    await Repository.UpdateAsync(current);
                }
                kept.Add(item.Id);
            }
            else
            {
                var newAssoc = CreateAssociation(leftId, item.Id, item.Description);
                await Repository.AddAsync(newAssoc);
                added.Add(item.Id);
            }
        }

        return new AssociationSyncResult<TKey>(added, removed, kept);
    }

    public virtual async Task SaveAsync(CancellationToken ct = default)
    {
        await UnitOfWork.SaveChangesAsync(ct);
        foreach (var pattern in CacheKeyPatterns)
            await Cache.RemoveByPatternAsync(pattern);
    }

    // ===== Query impl =====
    public virtual async Task<IReadOnlyList<SelectionListDto>> GetRightsAsync(TKey leftId, CancellationToken ct = default)
    {
        var cacheKey = $"{CacheKeyPrefix}:rights:{leftId}";
        var cached = await Cache.GetAsync<IReadOnlyList<SelectionListDto>>(cacheKey);
        if (cached is not null) return cached;

        var result = await ProjectRightsAsync(leftId, ct);
        await Cache.SetAsync(cacheKey, result, TimeSpan.FromMinutes(30));
        return result;
    }

    public virtual async Task<IReadOnlyList<SelectionListDto>> GetLeftsAsync(TKey rightId, CancellationToken ct = default)
    {
        var cacheKey = $"{CacheKeyPrefix}:lefts:{rightId}";
        var cached = await Cache.GetAsync<IReadOnlyList<SelectionListDto>>(cacheKey);
        if (cached is not null) return cached;

        var result = await ProjectLeftsAsync(rightId, ct);
        await Cache.SetAsync(cacheKey, result, TimeSpan.FromMinutes(30));
        return result;
    }
}