using MediatR;
using Core.Shared.Results;
using Template.Application.Common.DTOs;

namespace Template.Application.Common.Commands;

public abstract record SyncCommand<TLeftKey, TRightKey>(
    TLeftKey LeftId,
    IReadOnlyList<SyncItem<TRightKey>> Items
) : IRequest<Result<AssociationSyncResult<TRightKey>>>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>;