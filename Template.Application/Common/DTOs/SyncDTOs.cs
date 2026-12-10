namespace Template.Application.Common.DTOs;

public record SyncItem<TKey>(TKey Id, string? Description = null)
    where TKey : IEquatable<TKey>;

public record AssociationSyncResult<TKey>(
    IReadOnlyList<TKey> Added,
    IReadOnlyList<TKey> Removed,
    IReadOnlyList<TKey> Kept
) where TKey : IEquatable<TKey>;