using Core.Application.Abstractions;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Domain.Specifications;
using Core.Shared.DTOs;
using Core.Shared.Results;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System.Text.Json;

namespace Template.Application.Common.Services;

public abstract class FlatQueryServiceBase<TDbContext, TEntity, TDto, TKey>
    where TDbContext : DbContext
    where TEntity : BaseEntity
    where TDto : class
    where TKey : IEquatable<TKey>
{
    protected readonly ISpecificationRepository<TEntity, TKey> Specs;
    protected readonly ICachePublicService Cache;
    protected readonly ILogger Logger;

    protected FlatQueryServiceBase(
        ISpecificationRepository<TEntity, TKey> specs,
        ICachePublicService cache,
        ILogger logger)
    {
        Specs = specs;
        Cache = cache;
        Logger = logger;
    }

    protected abstract string CacheKeyPrefix { get; }
    protected abstract TDto MapToDto(TEntity entity);
    protected abstract SelectionListDto MapToSelection(TEntity entity);

    /// <summary>سناریوی paged list با cache-aside. Concrete سرویس wrapper typed می‌سازد.</summary>
    protected async Task<PagedResult<TDto>> ExecutePagedQueryAsync(
        object cacheKeyPayload,
        ISpecification<TEntity> spec,
        CancellationToken ct = default)
    {
        var payload = JsonSerializer.Serialize(cacheKeyPayload);
        var cacheKey = $"{CacheKeyPrefix}:list:{payload}";

        var cached = await Cache.GetAsync<PagedResult<TDto>>(cacheKey);
        if (cached is not null)
        {
            Logger.LogDebug("Cache hit: {Key}", cacheKey);
            return cached;
        }

        var (entities, total) = await Specs.FindBySpecAsync(spec);
        var items = entities.Select(MapToDto).ToList();
        var result = new PagedResult<TDto>(items, total);

        await Cache.SetAsync(cacheKey, result, TimeSpan.FromMinutes(30));
        return result;
    }

    /// <summary>سناریوی selection list با cache-aside.</summary>
    protected async Task<IReadOnlyList<SelectionListDto>> ExecuteSelectionQueryAsync(
        object cacheKeyPayload,
        ISpecification<TEntity> spec,
        CancellationToken ct = default)
    {
        var payload = JsonSerializer.Serialize(cacheKeyPayload);
        var cacheKey = $"{CacheKeyPrefix}:selection:{payload}";

        var cached = await Cache.GetAsync<IReadOnlyList<SelectionListDto>>(cacheKey);
        if (cached is not null)
        {
            Logger.LogDebug("Cache hit: {Key}", cacheKey);
            return cached;
        }

        var entities = await Specs.ListBySpecAsync(spec);
        var items = entities.Select(MapToSelection).ToList();

        await Cache.SetAsync(cacheKey, items, TimeSpan.FromMinutes(30));
        return items;
    }

    /// <summary>overload برای درختی‌ها که خروجی TreeSelectionListDto دارند.</summary>
    protected async Task<IReadOnlyList<TreeSelectionListDto>> ExecuteTreeSelectionQueryAsync(
        object cacheKeyPayload,
        ISpecification<TEntity> spec,
        Func<TEntity, TreeSelectionListDto> mapper,
        CancellationToken ct = default)
    {
        var payload = JsonSerializer.Serialize(cacheKeyPayload);
        var cacheKey = $"{CacheKeyPrefix}:tree:{payload}";

        var cached = await Cache.GetAsync<IReadOnlyList<TreeSelectionListDto>>(cacheKey);
        if (cached is not null)
        {
            Logger.LogDebug("Cache hit: {Key}", cacheKey);
            return cached;
        }

        var entities = await Specs.ListBySpecAsync(spec);
        var items = entities.Select(mapper).ToList();

        await Cache.SetAsync(cacheKey, items, TimeSpan.FromMinutes(30));
        return items;
    }
}