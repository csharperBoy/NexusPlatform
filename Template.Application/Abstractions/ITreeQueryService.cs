using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.DTOs;

namespace Template.Application.Abstractions;

public interface ITreeQueryService<TEntity, TDto, TKey> : IFlatQueryService<TEntity, TDto, TKey>
    where TEntity : BaseEntity
    where TDto : class
    where TKey : IEquatable<TKey>
{
    Task<IReadOnlyList<TreeSelectionListDto>> GetTreeSelectionListAsync(string? search,
        CancellationToken ct = default);
}