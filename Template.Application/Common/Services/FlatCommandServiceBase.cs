using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Core.Application.Abstractions;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Template.Application.Abstractions;

namespace Template.Application.Common.Services;

public abstract class FlatCommandServiceBase<TDbContext, TEntity, TKey, TCreateCmd, TUpdateCmd>
    : IFlatCommandService<TEntity, TKey, TCreateCmd, TUpdateCmd>
    where TDbContext : DbContext
    where TEntity : BaseEntity, IAuditableEntity, ISoftRemovable
    where TKey : IEquatable<TKey>
    where TCreateCmd : ICreateCommand<TKey>
    where TUpdateCmd : IUpdateCommand<TKey>
{
    protected readonly IRepository<TDbContext, TEntity, TKey> Repository;
    protected readonly IUnitOfWork<TDbContext> UnitOfWork;
    protected readonly ICachePublicService Cache;
    protected readonly ILogger Logger;

    protected FlatCommandServiceBase(
        IRepository<TDbContext, TEntity, TKey> repository,
        IUnitOfWork<TDbContext> unitOfWork,
        ICachePublicService cache,
        ILogger logger)
    {
        Repository = repository;
        UnitOfWork = unitOfWork;
        Cache = cache;
        Logger = logger;
    }

    /// <summary>پیشوند کلید cache برای invalidate کردن، مثلاً "epm:category".</summary>
    protected abstract string CacheKeyPrefix { get; }

    protected abstract TEntity CreateEntity(TCreateCmd cmd);
    protected abstract bool ApplyChanges(TEntity entity, TUpdateCmd cmd);
    protected abstract void RaiseChangeEvent(TEntity entity);

    public virtual async Task<TKey> CreateAsync(TCreateCmd cmd, CancellationToken ct = default)
    {
        var entity = CreateEntity(cmd);
        await Repository.AddAsync(entity);
        RaiseChangeEvent(entity);
        Logger.LogDebug("Created {Entity}", typeof(TEntity).Name);
        return (TKey)(object)entity.Id;
    }

    public virtual async Task<bool> UpdateAsync(TUpdateCmd cmd, CancellationToken ct = default)
    {
        var entity = await Repository.GetByIdAsync(cmd.Id);
        if (entity is null || entity.IsRemove)
            throw new KeyNotFoundException($"{typeof(TEntity).Name} '{cmd.Id}' was not found.");

        var hasChanges = ApplyChanges(entity, cmd);
        if (hasChanges)
        {
            entity.Touch();
            await Repository.UpdateAsync(entity);
            RaiseChangeEvent(entity);
        }
        return hasChanges;
    }

    public virtual async Task DeleteAsync(TKey id, CancellationToken ct = default)
    {
        var entity = await Repository.GetByIdAsync(id);
        if (entity is null)
            throw new KeyNotFoundException($"{typeof(TEntity).Name} '{id}' was not found.");

        await entity.SetIsRemove(true);
        await Repository.UpdateAsync(entity);
        RaiseChangeEvent(entity);
    }

    public virtual async Task SaveAsync(CancellationToken ct = default)
    {
        await UnitOfWork.SaveChangesAsync(ct);
        await Cache.RemoveByPatternAsync($"{CacheKeyPrefix}:*");
    }
}