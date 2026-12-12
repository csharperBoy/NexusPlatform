using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.DTOs;
using Core.Shared.Results;

namespace Template.Application.Abstractions;

public interface IFlatQueryService<TEntity, TDto, TKey>
    where TEntity : BaseEntity
    where TDto : class
    where TKey : IEquatable<TKey>
{
    Task<PagedResult<TDto>> GetListAsync(IFlatListQuery query, CancellationToken ct = default);
    Task<IReadOnlyList<SelectionListDto>> GetSelectionListAsync(string? search, CancellationToken ct = default);
    Task<TDto?> GetSingleAsync(TKey id, CancellationToken ct = default);
}