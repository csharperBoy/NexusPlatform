using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Core.Application.Abstractions;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Domain.Specifications;
using Core.Shared.DTOs;
using Core.Shared.Results;
using Template.Application.Abstractions;

namespace Template.Application.Common.Services;

public abstract class FlatEntityServiceBase<TDbContext, TEntity, TDto, TKey, TCreateCmd, TUpdateCmd>
    : IFlatCommandService<TEntity, TKey, TCreateCmd, TUpdateCmd>,
      IFlatQueryService<TEntity, TDto, TKey>
    where TDbContext : DbContext
    where TEntity : BaseEntity, IAuditableEntity, ISoftRemovable
    where TDto : class
    where TKey : IEquatable<TKey>
    where TCreateCmd : ICreateCommand<TKey>
    where TUpdateCmd : IUpdateCommand<TKey>
{
    protected readonly IRepository<TDbContext, TEntity, TKey> Repository;
    protected readonly IUnitOfWork<TDbContext> UnitOfWork;
    protected readonly ISpecificationRepository<TEntity, TKey> Specs;
    protected readonly ICachePublicService Cache;
    protected readonly ILogger Logger;

    protected FlatEntityServiceBase(
        IRepository<TDbContext, TEntity, TKey> repository,
        IUnitOfWork<TDbContext> unitOfWork,
        ISpecificationRepository<TEntity, TKey> specs,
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
    protected abstract TEntity CreateEntity(TCreateCmd cmd);
    protected abstract bool ApplyChanges(TEntity entity, TUpdateCmd cmd);
    protected abstract void RaiseChangeEvent(TEntity entity);
    protected abstract TDto MapToDto(TEntity entity);
    protected abstract SelectionListDto MapToSelection(TEntity entity);
    protected abstract ISpecification<TEntity> CreateSearchSpec(IFlatListQuery query);

    // ===== Commands =====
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

    // ===== Queries =====
    public virtual async Task<PagedResult<TDto>> GetListAsync(
       IFlatListQuery query, CancellationToken ct = default)
    {
        ValidatePaging(query.Take, query.Skip);
        var spec = CreateSearchSpec(query);
        var payload = BuildCachePayload(query);
        return await ExecutePagedQueryAsync(payload, spec, ct);
    }

    /// <summary>
    /// ساخت payload برای cache key. پیش‌فرض فقط فیلدهای پایه‌ی <see cref="IFlatListQuery"/> را شامل می‌شود.
    /// هر concrete service که فیلتر اختصاصی دارد (مثل Indicator با Type/EffectiveFrom) باید override کند
    /// و از <c>base.BuildCachePayload(query)</c> برای نگه‌داشتن فیلدهای پایه استفاده کند.
    /// </summary>
    /// <remarks>
    /// چرا payload صریح و نه serialize کردن query؟
    /// اگر query را با runtime type serialize کنیم:
    ///   • هر [JsonIgnore] آینده روی یک فیلتر، بی‌صدا از cache key حذف می‌شود → collision
    ///   • هر computed property جدید، بی‌صدا به cache key اضافه می‌شود → cache miss اضافی
    ///   • ترتیب propertyها ممکن است در نسخه‌های .NET تغییر کند → cache miss انبوه
    /// payload صریح یعنی هر فیلتر جدید آگاهانه اضافه می‌شود.
    /// </remarks>
    protected virtual object BuildCachePayload(IFlatListQuery query)
    {
        return new
        {
            query.Search,
            query.Take,
            query.Skip,
            query.SortBy,
            query.SortDirection
        };
    }

    public virtual async Task<IReadOnlyList<SelectionListDto>> GetSelectionListAsync(
        string? search, CancellationToken ct = default)
    {
        var query = new SimpleFlatListQuery { Search = search };
        var spec = CreateSearchSpec(query);
        var payload = new { search };
        return await ExecuteSelectionQueryAsync(payload, spec, ct);
    }

    // ===== Protected helpers =====
    protected async Task<PagedResult<TDto>> ExecutePagedQueryAsync(
        object cacheKeyPayload, ISpecification<TEntity> spec, CancellationToken ct)
    {
        var payload = JsonSerializer.Serialize(cacheKeyPayload);
        var cacheKey = $"{CacheKeyPrefix}:list:{payload}";

        var cached = await Cache.GetAsync<PagedResult<TDto>>(cacheKey);
        if (cached is not null) return cached;

        var (entities, total) = await Specs.FindBySpecAsync(spec);
        var items = entities.Select(MapToDto).ToList();
        var result = new PagedResult<TDto>(items, total);

        await Cache.SetAsync(cacheKey, result, TimeSpan.FromMinutes(30));
        return result;
    }

    protected async Task<IReadOnlyList<SelectionListDto>> ExecuteSelectionQueryAsync(
        object cacheKeyPayload, ISpecification<TEntity> spec, CancellationToken ct)
    {
        var payload = JsonSerializer.Serialize(cacheKeyPayload);
        var cacheKey = $"{CacheKeyPrefix}:selection:{payload}";

        var cached = await Cache.GetAsync<IReadOnlyList<SelectionListDto>>(cacheKey);
        if (cached is not null) return cached;

        var entities = await Specs.ListBySpecAsync(spec);
        var items = entities.Select(MapToSelection).ToList();

        await Cache.SetAsync(cacheKey, items, TimeSpan.FromMinutes(30));
        return items;
    }

    protected async Task<IReadOnlyList<TreeSelectionListDto>> ExecuteTreeSelectionQueryAsync(
        object cacheKeyPayload, ISpecification<TEntity> spec,
        Func<TEntity, TreeSelectionListDto> mapper, CancellationToken ct)
    {
        var payload = JsonSerializer.Serialize(cacheKeyPayload);
        var cacheKey = $"{CacheKeyPrefix}:tree:{payload}";

        var cached = await Cache.GetAsync<IReadOnlyList<TreeSelectionListDto>>(cacheKey);
        if (cached is not null) return cached;

        var entities = await Specs.ListBySpecAsync(spec);
        var items = entities.Select(mapper).ToList();

        await Cache.SetAsync(cacheKey, items, TimeSpan.FromMinutes(30));
        return items;
    }

    private static void ValidatePaging(int? take, int? skip)
    {
        if (take < 0) throw new ArgumentOutOfRangeException(nameof(take));
        if (skip < 0) throw new ArgumentOutOfRangeException(nameof(skip));
    }
    public virtual async Task<TDto?> GetSingleAsync(TKey id, CancellationToken ct = default)
    {
        var entity = await Repository.GetByIdAsync(id);
        if (entity is null || entity.IsRemove) return null;
        return MapToDto(entity);
    }
}