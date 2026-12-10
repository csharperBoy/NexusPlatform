using MediatR;
using Core.Shared.Results;
using Template.Application.Common.DTOs;

namespace Template.Application.Common.Commands;

/// <summary>
/// Abstract base. Concrete commands باید از این ارث ببرند تا MediatR بتواند
/// handler را به‌صورت یکتا resolve کند (چون دو رابطه می‌توانند TKey یکسان داشته باشند).
/// </summary>
public abstract record SyncCommand<TKey>(
    TKey LeftId,
    IReadOnlyList<SyncItem<TKey>> Items
) : IRequest<Result<AssociationSyncResult<TKey>>>
    where TKey : IEquatable<TKey>;