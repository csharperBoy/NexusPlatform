using MediatR;
using Core.Shared.Results;
using Template.Application.Common.DTOs;

namespace Template.Application.Common.Commands;

public abstract record SyncRightsCommand<TLeftKey, TRightKey>
    : IRequest<Result<AssociationSyncResult<TRightKey>>>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    public abstract TLeftKey LeftId { get; init; }
    public abstract IReadOnlyList<SyncItem<TRightKey>> Items { get; init; }
}


public abstract record SyncLeftsCommand<TRightKey, TLeftKey>
    : IRequest<Result<AssociationSyncResult<TLeftKey>>>
    where TRightKey : IEquatable<TRightKey>
    where TLeftKey : IEquatable<TLeftKey>
{
    public abstract TRightKey RightId { get; init; }
    public abstract IReadOnlyList<SyncItem<TLeftKey>> Items { get; init; }
}