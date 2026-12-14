using Core.Shared.DTOs;

namespace Template.Application.Abstractions;

public interface IAssociationQueryService<TLeft, TRight, TLeftKey, TRightKey>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    Task<IReadOnlyList<SelectionListDto>> GetRightsAsync(TLeftKey leftId, CancellationToken ct = default);
    Task<IReadOnlyList<SelectionListDto>> GetLeftsAsync(TRightKey rightId, CancellationToken ct = default);

    /// <summary>
    /// واکشی حقوق (rights) برای چند leftId در یک request.
    /// کلید map = leftId، مقدار = لیست آیتم‌های متصل (SelectionListDto).
    /// leftId بدون اتصال → کلید در map نیست یا آرایه‌ی خالی.
    /// </summary>
    Task<Dictionary<TLeftKey, IReadOnlyList<SelectionListDto>>> GetRightsBatchAsync(
        IReadOnlyList<TLeftKey> leftIds, CancellationToken ct = default);
}