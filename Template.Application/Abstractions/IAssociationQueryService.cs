using Core.Shared.DTOs;

namespace Template.Application.Abstractions;

public interface IAssociationQueryService<TLeft, TRight, TLeftKey, TRightKey>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    Task<IReadOnlyList<SelectionListDto>> GetRightsAsync(TLeftKey leftId, CancellationToken ct = default);
    Task<IReadOnlyList<SelectionListDto>> GetLeftsAsync(TRightKey rightId, CancellationToken ct = default);
}