using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.Results;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Queries;
using Template.Domain.Abstractions;

namespace Template.Application.Common.Handlers;

public abstract class GetMasterDetailsQueryHandler<TQuery, TDetail, TDetailDto, TMasterKey>
    : IRequestHandler<TQuery, Result<PagedResult<TDetailDto>>>
    where TQuery : IRequest<Result<PagedResult<TDetailDto>>>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TDetailDto : class
    where TMasterKey : IEquatable<TMasterKey>
{
    protected readonly IMasterDetailQueryService<TDetail, TDetailDto, TMasterKey> Service;
    protected readonly ILogger Logger;

    protected GetMasterDetailsQueryHandler(
        IMasterDetailQueryService<TDetail, TDetailDto, TMasterKey> service, ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<Result<PagedResult<TDetailDto>>> Handle(TQuery request, CancellationToken ct)
        => Result<PagedResult<TDetailDto>>.Ok(await ExecuteAsync(request, ct));

    protected abstract Task<PagedResult<TDetailDto>> ExecuteAsync(TQuery request, CancellationToken ct);
}

    public abstract class GetMasterDetailBatchQueryHandler<TQuery, TDetail, TDetailDto, TMasterKey>
    : IRequestHandler<TQuery, Result<Dictionary<TMasterKey, IReadOnlyList<TDetailDto>>>>
    where TQuery : GetMasterDetailBatchQuery<TMasterKey, TDetailDto>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TDetailDto : class
    where TMasterKey : IEquatable<TMasterKey>
    {
        protected readonly IMasterDetailQueryService<TDetail, TDetailDto, TMasterKey> Service;
        protected readonly ILogger Logger;

        protected GetMasterDetailBatchQueryHandler(
            IMasterDetailQueryService<TDetail, TDetailDto, TMasterKey> service,
            ILogger logger)
        {
            Service = service;
            Logger = logger;
        }

        public virtual async Task<Result<Dictionary<TMasterKey, IReadOnlyList<TDetailDto>>>> Handle(
            TQuery request, CancellationToken ct)
        {
            var result = await Service.GetBatchAsync(request.MasterIds, ct);
            return Result<Dictionary<TMasterKey, IReadOnlyList<TDetailDto>>>.Ok(result);
        }
    }
