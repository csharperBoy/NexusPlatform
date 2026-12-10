using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Core.Application.Abstractions;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Template.Application.Abstractions;
using Template.Application.Common.DTOs;
using Template.Domain.Abstractions;

namespace Template.Application.Common.Services;

public abstract class AssociationSyncServiceBase<TDbContext, TAssociation, TLeft, TRight, TKey>
    : IAssociationSyncService<TLeft, TRight, TKey>
    where TDbContext : DbContext
    where TAssociation : BaseEntity, IAuditableEntity, ISoftRemovable, IAssociationEntity<TLeft, TRight, TKey>
    where TLeft : class
    where TRight : class
    where TKey : IEquatable<TKey>
{
    protected readonly IRepository<TDbContext, TAssociation, TKey> Repository;
    protected readonly IUnitOfWork<TDbContext> UnitOfWork;
    protected readonly ICachePublicService Cache;
    protected readonly ILogger Logger;

    protected AssociationSyncServiceBase(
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

    /// <summary>کلیدهای cache که باید بعد از Sync invalidate شوند.</summary>
    protected abstract string[] CacheKeyPatterns { get; }

    /// <summary>واکشی رکوردهای فعلی (فعال) برای یک سمت چپ.</summary>
    protected abstract Task<IReadOnlyList<TAssociation>> GetExistingAsync(TKey leftId, CancellationToken ct);

    /// <summary>ساخت رکورد جدید.</summary>
    protected abstract TAssociation CreateAssociation(TKey leftId, TKey rightId, string? description);

    /// <summary>به‌روزرسانی متادیتای رکورد موجود. خروجی: آیا تغییری اعمال شد.</summary>
    protected virtual bool ApplyMetadata(TAssociation assoc, string? description) => false;

    /// <summary>رخداد دامنه برای invalidate.</summary>
    protected abstract void RaiseChangeEvent(TKey leftId);

    public virtual async Task<AssociationSyncResult<TKey>> SyncAsync(
        TKey leftId, IReadOnlyList<SyncItem<TKey>> items, CancellationToken ct = default)
    {
        var existing = await GetExistingAsync(leftId, ct);
        var existingById = existing.ToDictionary(x => x.GetRightId());
        var desiredIds = items.Select(x => x.Id).Distinct().ToHashSet();

        var added = new List<TKey>();
        var removed = new List<TKey>();
        var kept = new List<TKey>();

        // حذف‌ها (soft)
        foreach (var assoc in existing)
        {
            var rightId = assoc.GetRightId();
            if (!desiredIds.Contains(rightId))
            {
                await assoc.SetIsRemove(true);
                await Repository.UpdateAsync(assoc);
                removed.Add(rightId);
            }
        }

        // افزودن‌ها + به‌روزرسانی متادیتا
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

        RaiseChangeEvent(leftId);

        return new AssociationSyncResult<TKey>(added, removed, kept);
    }

    public virtual async Task SaveAsync(CancellationToken ct = default)
    {
        await UnitOfWork.SaveChangesAsync(ct);
        foreach (var pattern in CacheKeyPatterns)
            await Cache.RemoveByPatternAsync(pattern);
    }
}