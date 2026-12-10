using MediatR;
using Microsoft.Extensions.Logging;
using Core.Shared.DTOs;
using Core.Shared.Results;
using Template.Application.Abstractions;
using Core.Domain.Common.EntityProperties;

namespace Template.Application.Common.Handlers;

// Marker interfaces for queries
public interface IFlatListQuery<TDto> where TDto : class { }
public interface IFlatSelectionQuery { }

public abstract class GetListQueryHandler<TQuery, TEntity, TDto, TKey>
    : IRequestHandler<TQuery, Result<PagedResult<TDto>>>
    where TQuery : IRequest<Result<PagedResult<TDto>>>
    where TEntity : BaseEntity
    where TDto : class
    where TKey : IEquatable<TKey>
{
    protected readonly IFlatQueryService<TEntity, TDto, TKey> Service;
    protected readonly ILogger Logger;

    protected GetListQueryHandler(IFlatQueryService<TEntity, TDto, TKey> service, ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<Result<PagedResult<TDto>>> Handle(TQuery request, CancellationToken ct)
    {
        try
        {
            var result = await ExecuteAsync(request, ct);
            return Result<PagedResult<TDto>>.Ok(result);
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Failed to get {Entity} list", typeof(TEntity).Name);
            return Result<PagedResult<TDto>>.Fail(ex.Message);
        }
    }

    protected abstract Task<PagedResult<TDto>> ExecuteAsync(TQuery request, CancellationToken ct);
}

public abstract class GetSelectionListQueryHandler<TQuery, TEntity, TDto, TKey>
    : IRequestHandler<TQuery, Result<IList<SelectionListDto>>>
    where TQuery : IRequest<Result<IList<SelectionListDto>>>
    where TEntity :BaseEntity
    where TDto : class
    where TKey : IEquatable<TKey>
{
    protected readonly IFlatQueryService<TEntity, TDto, TKey> Service;
    protected readonly ILogger Logger;

    protected GetSelectionListQueryHandler(
        IFlatQueryService<TEntity, TDto, TKey> service, ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<Result<IList<SelectionListDto>>> Handle(TQuery request, CancellationToken ct)
    {
        try
        {
            var list = await Service.GetSelectionListAsync(ExtractSearch(request), ct);
            return Result<IList<SelectionListDto>>.Ok(list.ToList());
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Failed to get {Entity} selection list", typeof(TEntity).Name);
            return Result<IList<SelectionListDto>>.Fail(ex.Message);
        }
    }

    protected abstract string? ExtractSearch(TQuery request);
}