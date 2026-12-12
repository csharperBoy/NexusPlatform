using Core.Application.Abstractions;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.DTOs;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;

namespace Template.Application.Common.Services;

public abstract class TreeEntityServiceBase<TDbContext, TEntity, TDto, TKey, TCreateCmd, TUpdateCmd>
    : FlatEntityServiceBase<TDbContext, TEntity, TDto, TKey, TCreateCmd, TUpdateCmd>,
      ITreeQueryService<TEntity, TDto, TKey>
    where TDbContext : DbContext
    where TEntity : BaseEntity, IAuditableEntity, ISoftRemovable
    where TDto : class
    where TKey : IEquatable<TKey>
    where TCreateCmd : ICreateCommand<TKey>
    where TUpdateCmd : IUpdateCommand<TKey>
{
    protected TreeEntityServiceBase(
        IRepository<TDbContext, TEntity, TKey> repository,
        IUnitOfWork<TDbContext> unitOfWork,
        ISpecificationRepository<TEntity, TKey> specs,
        ICachePublicService cache,
        ILogger logger)
        : base(repository, unitOfWork, specs, cache, logger) { }

    protected abstract TreeSelectionListDto MapToTreeSelection(TEntity entity);

    public virtual async Task<IReadOnlyList<TreeSelectionListDto>> GetTreeSelectionListAsync(
        string? search, CancellationToken ct = default)
    {
        var query = new SimpleFlatListQuery { Search = search };
        var spec = CreateSearchSpec(query);
        var payload = new { search };
        return await ExecuteTreeSelectionQueryAsync(payload, spec, MapToTreeSelection, ct);
    }
}