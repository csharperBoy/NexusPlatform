using Template.Application.Common.DTOs;

namespace Template.Application.Abstractions;

public interface IAssociationSyncService<TLeft, TRight, TLeftKey, TRightKey>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    Task<AssociationSyncResult<TRightKey>> SyncRightsAsync(
        TLeftKey leftId, IReadOnlyList<SyncItem<TRightKey>> items, CancellationToken ct = default);

    Task<AssociationSyncResult<TLeftKey>> SyncLeftsAsync(
        TRightKey rightId, IReadOnlyList<SyncItem<TLeftKey>> items, CancellationToken ct = default);

    Task SaveAsync(CancellationToken ct = default);
}