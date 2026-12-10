using MediatR;
using Microsoft.Extensions.Logging;
using Core.Shared.Results;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.DTOs;

namespace Template.Application.Common.Handlers;

public abstract class SyncCommandHandler<TCommand, TLeft, TRight, TKey>
    : IRequestHandler<TCommand, Result<AssociationSyncResult<TKey>>>
    where TCommand : SyncCommand<TKey>
    where TKey : IEquatable<TKey>
{
    private readonly IAssociationSyncService<TLeft, TRight, TKey> _service;
    protected readonly ILogger Logger;

    protected SyncCommandHandler(
        IAssociationSyncService<TLeft, TRight, TKey> service,
        ILogger logger)
    {
        _service = service;
        Logger = logger;
    }

    public virtual async Task<Result<AssociationSyncResult<TKey>>> Handle(
        TCommand request, CancellationToken ct)
    {
        try
        {
            Logger.LogInformation("Syncing {Left}-{Right} for {LeftId}",
                typeof(TLeft).Name, typeof(TRight).Name, request.LeftId);
            var result = await _service.SyncAsync(request.LeftId, request.Items, ct);
            await _service.SaveAsync(ct);
            return Result<AssociationSyncResult<TKey>>.Ok(result);
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Sync failed for {LeftId}", request.LeftId);
            return Result<AssociationSyncResult<TKey>>.Fail(ex.Message);
        }
    }
}