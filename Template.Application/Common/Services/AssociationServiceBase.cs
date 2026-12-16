using Core.Application.Abstractions;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Domain.Common.EntityProperties;
using Core.Shared.DTOs;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System.Text.Json;
using Template.Application.Abstractions;
using Template.Application.Common.DTOs;
using Template.Domain.Abstractions;

namespace Template.Application.Common.Services;

public abstract class AssociationServiceBase<
    TDbContext, TAssociation, TLeft, TRight, TLeftKey, TRightKey, TLeftDto, TRightDto>
    : IAssociationSyncService<TLeft, TRight, TLeftKey, TRightKey>,
      IAssociationQueryService<TLeft, TRight, TLeftKey, TRightKey>,
      IAssociationFullQueryService<TLeft, TRight, TLeftKey, TRightKey, TLeftDto, TRightDto>
    where TDbContext : DbContext
    where TAssociation : BaseEntity, IAuditableEntity, ISoftRemovable,
                         IAssociationEntity<TLeft, TRight, TLeftKey, TRightKey>
    where TLeft : class
    where TRight : class
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
    where TLeftDto : class
    where TRightDto : class
{
    protected readonly IRepository<TDbContext, TAssociation, Guid> Repository;
    protected readonly IUnitOfWork<TDbContext> UnitOfWork;
    protected readonly ICachePublicService Cache;
    protected readonly ILogger Logger;

    protected AssociationServiceBase(
        IRepository<TDbContext, TAssociation, Guid> repository,
        IUnitOfWork<TDbContext> unitOfWork,
        ICachePublicService cache,
        ILogger logger)
    {
        Repository = repository;
        UnitOfWork = unitOfWork;
        Cache = cache;
        Logger = logger;
    }

    // ===== Abstract =====
    protected abstract string[] CacheKeyPatterns { get; }
    protected abstract Task<IReadOnlyList<TAssociation>> GetExistingAsync(TLeftKey leftId, CancellationToken ct);
    protected abstract Task<IReadOnlyList<TAssociation>> GetExistingByRightAsync(TRightKey rightId, CancellationToken ct);
    protected abstract TAssociation CreateAssociation(TLeftKey leftId, TRightKey rightId, string? description);
    protected virtual bool ApplyMetadata(TAssociation assoc, string? description) => false;
    protected virtual Task OnAssociationRemovedAsync(TAssociation assoc, CancellationToken ct) => Task.CompletedTask;

    protected abstract string CacheKeyPrefix { get; }
    protected abstract Task<IReadOnlyList<SelectionListDto>> ProjectRightsAsync(TLeftKey leftId, CancellationToken ct);
    protected abstract Task<IReadOnlyList<SelectionListDto>> ProjectLeftsAsync(TRightKey rightId, CancellationToken ct);

    protected abstract TRightDto MapRightToDto(TRight entity);
    protected abstract TLeftDto MapLeftToDto(TLeft entity);

    // ===== Sync (left side) =====
    public virtual async Task<AssociationSyncResult<TRightKey>> SyncRightsAsync(
        TLeftKey leftId, IReadOnlyList<SyncItem<TRightKey>> items, CancellationToken ct = default)
    {
        var existing = await GetExistingAsync(leftId, ct);
        var existingById = existing.ToDictionary(x => x.GetRightId());
        var desiredIds = items.Select(x => x.Id).Distinct().ToHashSet();

        var added = new List<TRightKey>();
        var removed = new List<TRightKey>();
        var kept = new List<TRightKey>();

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

        return new AssociationSyncResult<TRightKey>(added, removed, kept);
    }

    // ===== Sync (right side) =====
    public virtual async Task<AssociationSyncResult<TLeftKey>> SyncLeftsAsync(
        TRightKey rightId, IReadOnlyList<SyncItem<TLeftKey>> items, CancellationToken ct = default)
    {
        var existing = await GetExistingByRightAsync(rightId, ct);
        var existingById = existing.ToDictionary(x => x.GetLeftId());
        var desiredIds = items.Select(x => x.Id).Distinct().ToHashSet();

        var added = new List<TLeftKey>();
        var removed = new List<TLeftKey>();
        var kept = new List<TLeftKey>();

        foreach (var assoc in existing)
        {
            var leftId = assoc.GetLeftId();
            if (!desiredIds.Contains(leftId))
            {
                await assoc.SetIsRemove(true);
                await Repository.UpdateAsync(assoc);
                await OnAssociationRemovedAsync(assoc, ct);
                removed.Add(leftId);
            }
        }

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
                var newAssoc = CreateAssociation(item.Id, rightId, item.Description);
                await Repository.AddAsync(newAssoc);
                added.Add(item.Id);
            }
        }

        return new AssociationSyncResult<TLeftKey>(added, removed, kept);
    }

    public virtual async Task SaveAsync(CancellationToken ct = default)
    {
        await UnitOfWork.SaveChangesAsync(ct);
        foreach (var pattern in CacheKeyPatterns)
            await Cache.RemoveByPatternAsync(pattern);
    }

    // ===== Queries =====
    public virtual async Task<IReadOnlyList<SelectionListDto>> GetRightsAsync(TLeftKey leftId, CancellationToken ct = default)
    {
        var cacheKey = $"{CacheKeyPrefix}:rights:{leftId}";
        var cached = await Cache.GetAsync<IReadOnlyList<SelectionListDto>>(cacheKey);
        if (cached is not null) return cached;

        var result = await ProjectRightsAsync(leftId, ct);
        await Cache.SetAsync(cacheKey, result, TimeSpan.FromMinutes(30));
        return result;
    }

    public virtual async Task<IReadOnlyList<SelectionListDto>> GetLeftsAsync(TRightKey rightId, CancellationToken ct = default)
    {
        var cacheKey = $"{CacheKeyPrefix}:lefts:{rightId}";
        var cached = await Cache.GetAsync<IReadOnlyList<SelectionListDto>>(cacheKey);
        if (cached is not null) return cached;

        var result = await ProjectLeftsAsync(rightId, ct);
        await Cache.SetAsync(cacheKey, result, TimeSpan.FromMinutes(30));
        return result;
    }

    public virtual async Task<Dictionary<TLeftKey, IReadOnlyList<SelectionListDto>>> GetRightsBatchAsync(
        IReadOnlyList<TLeftKey> leftIds, CancellationToken ct = default)
    {
        if (leftIds == null || leftIds.Count == 0) return new();

        var result = new Dictionary<TLeftKey, IReadOnlyList<SelectionListDto>>();
        foreach (var leftId in leftIds)
        {
            result[leftId] = await GetRightsAsync(leftId, ct);
        }
        return result;
    }

    public virtual async Task<Dictionary<TRightKey, IReadOnlyList<SelectionListDto>>> GetLeftsBatchAsync(
        IReadOnlyList<TRightKey> rightIds, CancellationToken ct = default)
    {
        if (rightIds == null || rightIds.Count == 0) return new();

        var result = new Dictionary<TRightKey, IReadOnlyList<SelectionListDto>>();
        foreach (var rightId in rightIds)
        {
            result[rightId] = await GetLeftsAsync(rightId, ct);
        }
        return result;
    }

    public virtual Task<IReadOnlyList<TRightDto>> GetRightsFullAsync(
        TLeftKey leftId, CancellationToken ct = default)
    {
        throw new NotImplementedException(
            $"{GetType().Name} must override GetRightsFullAsync.");
    }

    public virtual Task<IReadOnlyList<TLeftDto>> GetLeftsFullAsync(
        TRightKey rightId, CancellationToken ct = default)
    {
        throw new NotImplementedException(
            $"{GetType().Name} must override GetLeftsFullAsync.");
    }
}