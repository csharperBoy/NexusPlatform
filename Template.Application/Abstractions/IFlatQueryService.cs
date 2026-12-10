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
    Task<PagedResult<TDto>> GetListAsync(string? search, int? take, int? skip,
        string? sortBy, string? sortDirection, CancellationToken ct = default);

    Task<IReadOnlyList<SelectionListDto>> GetSelectionListAsync(string? search,
        CancellationToken ct = default);
}