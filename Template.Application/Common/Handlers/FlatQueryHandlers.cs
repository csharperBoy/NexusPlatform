using MediatR;
using Microsoft.Extensions.Logging;
using Core.Shared.DTOs;
using Core.Shared.Results;

namespace Template.Application.Common.Handlers;

public abstract class GetListQueryHandler<TQuery, TDto>
    : IRequestHandler<TQuery, Result<PagedResult<TDto>>>
    where TQuery : IRequest<Result<PagedResult<TDto>>>
    where TDto : class
{
    protected readonly ILogger Logger;

    protected GetListQueryHandler(ILogger logger) => Logger = logger;

    public virtual async Task<Result<PagedResult<TDto>>> Handle(TQuery request, CancellationToken ct)
    {
        try { return Result<PagedResult<TDto>>.Ok(await ExecuteAsync(request, ct)); }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Failed to get list for {Query}", typeof(TQuery).Name);
            return Result<PagedResult<TDto>>.Fail(ex.Message);
        }
    }

    protected abstract Task<PagedResult<TDto>> ExecuteAsync(TQuery request, CancellationToken ct);
}

public abstract class GetSelectionListQueryHandler<TQuery, TSelectionDto>
    : IRequestHandler<TQuery, Result<IList<TSelectionDto>>>
    where TQuery : IRequest<Result<IList<TSelectionDto>>>
    where TSelectionDto : class
{
    protected readonly ILogger Logger;

    protected GetSelectionListQueryHandler(ILogger logger) => Logger = logger;

    public virtual async Task<Result<IList<TSelectionDto>>> Handle(TQuery request, CancellationToken ct)
    {
        try
        {
            var list = await ExecuteAsync(request, ct);
            return Result<IList<TSelectionDto>>.Ok(list.ToList());
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Failed to get selection list for {Query}", typeof(TQuery).Name);
            return Result<IList<TSelectionDto>>.Fail(ex.Message);
        }
    }

    protected abstract Task<IReadOnlyList<TSelectionDto>> ExecuteAsync(TQuery request, CancellationToken ct);
}