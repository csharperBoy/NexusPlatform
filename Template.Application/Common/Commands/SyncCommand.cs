using MediatR;
using Core.Shared.Results;
using Template.Application.Common.DTOs;

namespace Template.Application.Common.Commands;

public abstract record SyncCommand<TLeftKey, TRightKey>
    : IRequest<Result<AssociationSyncResult<TRightKey>>>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    public abstract TLeftKey LeftId { get; init; }
    public abstract IReadOnlyList<SyncItem<TRightKey>> Items { get; init; }
}