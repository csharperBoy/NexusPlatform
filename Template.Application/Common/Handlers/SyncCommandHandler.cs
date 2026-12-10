using MediatR;
using Microsoft.Extensions.Logging;
using Core.Shared.Results;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.DTOs;

namespace Template.Application.Common.Handlers;

public class SyncCommandHandler<TKey, TLeft, TRight>
    : IRequestHandler<SyncCommand<TKey>, Result<AssociationSyncResult<TKey>>>
    where TKey : IEquatable<TKey>
{
    private readonly IAssociationSyncService<TLeft, TRight, TKey> _service;
    private readonly ILogger<SyncCommandHandler<TKey, TLeft, TRight>> _logger;

    public SyncCommandHandler(
        IAssociationSyncService<TLeft, TRight, TKey> service,
        ILogger<SyncCommandHandler<TKey, TLeft, TRight>> logger)
    {
        _service = service;
        _logger = logger;
    }

    public async Task<Result<AssociationSyncResult<TKey>>> Handle(
        SyncCommand<TKey> request, CancellationToken ct)
    {
        try
        {
            _logger.LogInformation("Syncing {Left}-{Right} for {LeftId}",
                typeof(TLeft).Name, typeof(TRight).Name, request.LeftId);
            var result = await _service.SyncAsync(request.LeftId, request.Items, ct);
            await _service.SaveAsync(ct);
            return Result<AssociationSyncResult<TKey>>.Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Sync failed for {LeftId}", request.LeftId);
            return Result<AssociationSyncResult<TKey>>.Fail(ex.Message);
        }
    }
}