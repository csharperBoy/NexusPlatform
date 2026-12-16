using Core.Shared.DTOs;

namespace Template.Application.Abstractions;

public interface IAssociationQueryService<TLeft, TRight, TLeftKey, TRightKey>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    Task<IReadOnlyList<SelectionListDto>> GetRightsAsync(TLeftKey leftId, CancellationToken ct = default);
    Task<IReadOnlyList<SelectionListDto>> GetLeftsAsync(TRightKey rightId, CancellationToken ct = default);

    Task<Dictionary<TLeftKey, IReadOnlyList<SelectionListDto>>> GetRightsBatchAsync(
        IReadOnlyList<TLeftKey> leftIds, CancellationToken ct = default);

    Task<Dictionary<TRightKey, IReadOnlyList<SelectionListDto>>> GetLeftsBatchAsync(
        IReadOnlyList<TRightKey> rightIds, CancellationToken ct = default);
}

/// <summary>
/// قرارداد واکشی حقوق کامل (DTO کامل هر right entity) برای modal با همه ستون‌ها.
/// </summary>
public interface IAssociationFullQueryService<TLeft, TRight, TLeftKey, TRightKey, TLeftDto, TRightDto>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
    where TLeftDto : class
    where TRightDto : class
{
    Task<IReadOnlyList<TRightDto>> GetRightsFullAsync(TLeftKey leftId, CancellationToken ct = default);
    Task<IReadOnlyList<TLeftDto>> GetLeftsFullAsync(TRightKey rightId, CancellationToken ct = default);
}