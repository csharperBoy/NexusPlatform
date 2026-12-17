using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Core.Application.Abstractions;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Domain.Specifications;
using Core.Shared.Results;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Domain.Abstractions;

namespace Template.Application.Common.Services;

public abstract class MasterDetailServiceBase<TDbContext, TDetail, TMaster, TDetailDto, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd>
    : IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd>,
      IMasterDetailQueryService<TDetail, TDetailDto, TMasterKey>
    where TDbContext : DbContext
    where TDetail : BaseEntity, IAuditableEntity, ISoftRemovable, IDetailEntity<TMasterKey>
    where TMaster : BaseEntity
    where TDetailDto : class
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TCreateCmd : CreateMasterCommand<TMasterKey, TDetailKey>
    where TUpdateCmd : UpdateMasterCommand<TMasterKey, TDetailKey>
    where TDeleteCmd : DeleteMasterCommand<TMasterKey, TDetailKey>
{
    protected readonly IRepository<TDbContext, TDetail, TDetailKey> Repository;
    protected readonly IUnitOfWork<TDbContext> UnitOfWork;
    protected readonly ISpecificationRepository<TDetail, TDetailKey> Specs;
    protected readonly ICachePublicService Cache;
    protected readonly ILogger Logger;

    protected MasterDetailServiceBase(
        IRepository<TDbContext, TDetail, TDetailKey> repository,
        IUnitOfWork<TDbContext> unitOfWork,
        ISpecificationRepository<TDetail, TDetailKey> specs,
        ICachePublicService cache,
        ILogger logger)
    {
        Repository = repository;
        UnitOfWork = unitOfWork;
        Specs = specs;
        Cache = cache;
        Logger = logger;
    }

    // ===== Abstract =====
    protected abstract string CacheKeyPrefix { get; }
    protected abstract TDetail CreateEntity(TCreateCmd cmd);
    protected abstract bool ApplyChanges(TDetail entity, TUpdateCmd cmd);
    protected abstract void RaiseChangeEvent(TDetail entity);
    protected abstract TDetailDto MapToDto(TDetail entity);
    protected abstract ISpecification<TDetail> CreateListSpec(TMasterKey masterId, int? take, int? skip);

    // ===== Commands =====
    public virtual async Task<TDetailKey> CreateAsync(TCreateCmd cmd, CancellationToken ct = default)
    {
        var entity = CreateEntity(cmd);
        await ValidateCreateAsync(entity, ct);
        await Repository.AddAsync(entity);
        RaiseChangeEvent(entity);
        Logger.LogDebug("Created {Detail} for master {MasterId}", typeof(TDetail).Name, cmd.MasterId);
        return (TDetailKey)(object)entity.Id;
    }

    public virtual async Task<bool> UpdateAsync(TUpdateCmd cmd, CancellationToken ct = default)
    {
        var entity = await Repository.GetByIdAsync(cmd.Id);
        if (entity is null || entity.IsRemove)
            throw new KeyNotFoundException($"{typeof(TDetail).Name} '{cmd.Id}' was not found.");

        if (!entity.GetMasterId().Equals(cmd.MasterId))
            throw new InvalidOperationException(
                $"{typeof(TDetail).Name} '{cmd.Id}' does not belong to master '{cmd.MasterId}'.");

        var hasChanges = ApplyChanges(entity, cmd);
        if (hasChanges)
        {
            await ValidateUpdateAsync(entity, ct);
            entity.Touch();
            await Repository.UpdateAsync(entity);
            RaiseChangeEvent(entity);
        }
        return hasChanges;
    }

    public virtual async Task DeleteAsync(TDeleteCmd cmd, CancellationToken ct = default)
    {
        var entity = await Repository.GetByIdAsync(cmd.Id);
        if (entity is null)
            throw new KeyNotFoundException($"{typeof(TDetail).Name} '{cmd.Id}' was not found.");

        if (!entity.GetMasterId().Equals(cmd.MasterId))
            throw new InvalidOperationException(
                $"{typeof(TDetail).Name} '{cmd.Id}' does not belong to master '{cmd.MasterId}'.");

        await entity.SetIsRemove(true);
        await Repository.UpdateAsync(entity);
        RaiseChangeEvent(entity);
    }

    public virtual async Task SaveAsync(CancellationToken ct = default)
    {
        await UnitOfWork.SaveChangesAsync(ct);
        await Cache.RemoveByPatternAsync($"{CacheKeyPrefix}:*");
    }

    // ===== Query =====
    public virtual async Task<PagedResult<TDetailDto>> GetDetailsAsync(
        TMasterKey masterId, int? take, int? skip, CancellationToken ct = default)
    {
        if (take < 0) throw new ArgumentOutOfRangeException(nameof(take));
        if (skip < 0) throw new ArgumentOutOfRangeException(nameof(skip));

        var payload = new { masterId, take, skip };
        var cacheKey = $"{CacheKeyPrefix}:list:{JsonSerializer.Serialize(payload)}";

        var cached = await Cache.GetAsync<PagedResult<TDetailDto>>(cacheKey);
        if (cached is not null) return cached;

        var spec = CreateListSpec(masterId, take, skip);
        var (entities, total) = await Specs.FindBySpecAsync(spec);
        var items = entities.Select(MapToDto).ToList();
        var result = new PagedResult<TDetailDto>(items, total);

        await Cache.SetAsync(cacheKey, result, TimeSpan.FromMinutes(30));
        return result;
    }
    /// <summary>
    /// Concrete service باید specification برای batch fetch بسازد.
    /// مثلاً: <c>new IndicatorValueBatchSpec(masterIds)</c>
    /// </summary>
    protected abstract ISpecification<TDetail> CreateBatchListSpec(
        IReadOnlyList<TMasterKey> masterIds);

    public virtual async Task<Dictionary<TMasterKey, IReadOnlyList<TDetailDto>>> GetBatchAsync(
        IReadOnlyList<TMasterKey> masterIds, CancellationToken ct = default)
    {
        if (masterIds == null || masterIds.Count == 0)
            return new Dictionary<TMasterKey, IReadOnlyList<TDetailDto>>();

        var payload = new { masterIds };
        var cacheKey = $"{CacheKeyPrefix}:batch:{JsonSerializer.Serialize(payload)}";

        var cached = await Cache.GetAsync<Dictionary<TMasterKey, IReadOnlyList<TDetailDto>>>(cacheKey);
        if (cached is not null) return cached;

        var spec = CreateBatchListSpec(masterIds);
        var entities = await Specs.ListBySpecAsync(spec);

        var result = entities
            .GroupBy(x => x.GetMasterId())
            .ToDictionary(
                g => g.Key,
                g => (IReadOnlyList<TDetailDto>)g.Select(MapToDto).ToList());

        await Cache.SetAsync(cacheKey, result, TimeSpan.FromMinutes(30));
        return result;
    }

    protected virtual Task ValidateCreateAsync(TDetail entity, CancellationToken ct) => Task.CompletedTask;
    protected virtual Task ValidateUpdateAsync(TDetail entity, CancellationToken ct) => Task.CompletedTask;
}