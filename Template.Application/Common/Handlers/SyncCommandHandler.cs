using MediatR;
using Microsoft.Extensions.Logging;
using Core.Shared.Results;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.DTOs;

namespace Template.Application.Common.Handlers;

public abstract class SyncRightsCommandHandler<TCommand, TLeft, TRight, TLeftKey, TRightKey>
    : IRequestHandler<TCommand, Result<AssociationSyncResult<TRightKey>>>
    where TCommand : SyncRightsCommand<TLeftKey, TRightKey>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    private readonly IAssociationSyncService<TLeft, TRight, TLeftKey, TRightKey> _service;
    protected readonly ILogger Logger;

    protected SyncRightsCommandHandler(
        IAssociationSyncService<TLeft, TRight, TLeftKey, TRightKey> service, ILogger logger)
    {
        _service = service;
        Logger = logger;
    }

    public virtual async Task<Result<AssociationSyncResult<TRightKey>>> Handle(
        TCommand request, CancellationToken ct)
    {
        var result = await _service.SyncRightsAsync(request.LeftId, request.Items, ct);
        await _service.SaveAsync(ct);
        return Result<AssociationSyncResult<TRightKey>>.Ok(result);
    }
}


public abstract class SyncLeftsCommandHandler<TCommand, TLeft, TRight, TLeftKey, TRightKey>
    : IRequestHandler<TCommand, Result<AssociationSyncResult<TLeftKey>>>
    where TCommand : SyncLeftsCommand<TRightKey, TLeftKey>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    private readonly IAssociationSyncService<TLeft, TRight, TLeftKey, TRightKey> _service;
    protected readonly ILogger Logger;

    protected SyncLeftsCommandHandler(
        IAssociationSyncService<TLeft, TRight, TLeftKey, TRightKey> service,
        ILogger logger)
    {
        _service = service;
        Logger = logger;
    }

    public virtual async Task<Result<AssociationSyncResult<TLeftKey>>> Handle(
        TCommand request, CancellationToken ct)
    {
        var result = await _service.SyncLeftsAsync(request.RightId, request.Items, ct);
        await _service.SaveAsync(ct);
        return Result<AssociationSyncResult<TLeftKey>>.Ok(result);
    }
}