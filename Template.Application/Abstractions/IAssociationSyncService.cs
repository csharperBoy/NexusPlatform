using Template.Application.Common.DTOs;

namespace Template.Application.Abstractions;

public interface IAssociationSyncService<TLeft, TRight, TKey>
    where TKey : IEquatable<TKey>
{
    Task<AssociationSyncResult<TKey>> SyncAsync(TKey leftId, IReadOnlyList<SyncItem<TKey>> items,
        CancellationToken ct = default);
    Task SaveAsync(CancellationToken ct = default);
}