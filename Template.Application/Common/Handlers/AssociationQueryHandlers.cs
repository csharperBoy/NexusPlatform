using MediatR;
using Microsoft.Extensions.Logging;
using Core.Shared.DTOs;
using Core.Shared.Results;
using Template.Application.Abstractions;
using Template.Application.Common.Queries;

namespace Template.Application.Common.Handlers;

public abstract class GetRightsByLeftQueryHandler<TQuery, TLeft, TRight, TLeftKey, TRightKey>
    : IRequestHandler<TQuery, Result<IList<SelectionListDto>>>
    where TQuery : GetRightsByLeftQuery<TLeftKey>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    private readonly IAssociationQueryService<TLeft, TRight, TLeftKey, TRightKey> _service;
    protected readonly ILogger Logger;

    protected GetRightsByLeftQueryHandler(
        IAssociationQueryService<TLeft, TRight, TLeftKey, TRightKey> service, ILogger logger)
    {
        _service = service;
        Logger = logger;
    }

    public virtual async Task<Result<IList<SelectionListDto>>> Handle(
        TQuery request, CancellationToken ct)
    {
        try
        {
            var list = await _service.GetRightsAsync(request.LeftId, ct);
            return Result<IList<SelectionListDto>>.Ok(list.ToList());
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Failed to get rights for {LeftId}", request.LeftId);
            return Result<IList<SelectionListDto>>.Fail(ex.Message);
        }
    }
}

public abstract class GetLeftsByRightQueryHandler<TQuery, TLeft, TRight, TLeftKey, TRightKey>
    : IRequestHandler<TQuery, Result<IList<SelectionListDto>>>
    where TQuery : GetLeftsByRightQuery<TRightKey>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    private readonly IAssociationQueryService<TLeft, TRight, TLeftKey, TRightKey> _service;
    protected readonly ILogger Logger;

    protected GetLeftsByRightQueryHandler(
        IAssociationQueryService<TLeft, TRight, TLeftKey, TRightKey> service, ILogger logger)
    {
        _service = service;
        Logger = logger;
    }

    public virtual async Task<Result<IList<SelectionListDto>>> Handle(
        TQuery request, CancellationToken ct)
    {
        try
        {
            var list = await _service.GetLeftsAsync(request.RightId, ct);
            return Result<IList<SelectionListDto>>.Ok(list.ToList());
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Failed to get lefts for {RightId}", request.RightId);
            return Result<IList<SelectionListDto>>.Fail(ex.Message);
        }
    }
}