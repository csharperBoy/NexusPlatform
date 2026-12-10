using Core.Shared.DTOs;

namespace Template.Application.Abstractions;

public interface IAssociationQueryService<TLeft, TRight, TKey>
    where TKey : IEquatable<TKey>
{
    Task<IReadOnlyList<SelectionListDto>> GetRightsAsync(TKey leftId, CancellationToken ct = default);
    Task<IReadOnlyList<SelectionListDto>> GetLeftsAsync(TKey rightId, CancellationToken ct = default);
}