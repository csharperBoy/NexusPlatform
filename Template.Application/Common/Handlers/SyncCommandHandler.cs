using MediatR;
using Microsoft.Extensions.Logging;
using Core.Shared.Results;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.DTOs;

namespace Template.Application.Common.Handlers;

public abstract class SyncCommandHandler<TCommand, TLeft, TRight, TLeftKey, TRightKey>
    : IRequestHandler<TCommand, Result<AssociationSyncResult<TRightKey>>>
    where TCommand : SyncCommand<TLeftKey, TRightKey>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    private readonly IAssociationSyncService<TLeft, TRight, TLeftKey, TRightKey> _service;
    protected readonly ILogger Logger;

    protected SyncCommandHandler(
        IAssociationSyncService<TLeft, TRight, TLeftKey, TRightKey> service,
        ILogger logger)
    {
        _service = service;
        Logger = logger;
    }

    public virtual async Task<Result<AssociationSyncResult<TRightKey>>> Handle(
        TCommand request, CancellationToken ct)
    {
        try
        {
            Logger.LogInformation("Syncing {Left}-{Right} for {LeftId}",
                typeof(TLeft).Name, typeof(TRight).Name, request.LeftId);
            var result = await _service.SyncAsync(request.LeftId, request.Items, ct);
            await _service.SaveAsync(ct);
            return Result<AssociationSyncResult<TRightKey>>.Ok(result);
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Sync failed for {LeftId}", request.LeftId);
            return Result<AssociationSyncResult<TRightKey>>.Fail(ex.Message);
        }
    }
}