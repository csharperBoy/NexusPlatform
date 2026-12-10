using MediatR;
using Core.Shared.Results;
using Template.Application.Common.DTOs;

namespace Template.Application.Common.Commands;

public record SyncCommand<TKey>(
    TKey LeftId,
    IReadOnlyList<SyncItem<TKey>> Items
) : IRequest<Result<AssociationSyncResult<TKey>>>
    where TKey : IEquatable<TKey>;