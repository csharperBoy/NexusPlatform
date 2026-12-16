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
        var list = await _service.GetRightsAsync(request.LeftId, ct);
        return Result<IList<SelectionListDto>>.Ok(list.ToList());
    }
}
public abstract class GetRightsFullQueryHandler<TQuery, TLeft, TRight, TLeftKey, TRightKey, TLeftDto, TRightDto>
    : IRequestHandler<TQuery, Result<IReadOnlyList<TRightDto>>>
    where TQuery : GetRightsFullQuery<TLeftKey, TRightDto>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
    where TLeftDto : class
    where TRightDto : class
{
    private readonly IAssociationFullQueryService<TLeft, TRight, TLeftKey, TRightKey, TLeftDto, TRightDto> _service;
    protected readonly ILogger Logger;

    protected GetRightsFullQueryHandler(
        IAssociationFullQueryService<TLeft, TRight, TLeftKey, TRightKey, TLeftDto, TRightDto> service,
        ILogger logger)
    {
        _service = service;
        Logger = logger;
    }

    public virtual async Task<Result<IReadOnlyList<TRightDto>>> Handle(
        TQuery request, CancellationToken ct)
    {
        var result = await _service.GetRightsFullAsync(request.LeftId, ct);
        return Result<IReadOnlyList<TRightDto>>.Ok(result);
    }
}
public abstract class GetLeftsBatchQueryHandler<TQuery, TLeft, TRight, TLeftKey, TRightKey>
    : IRequestHandler<TQuery, Result<Dictionary<TRightKey, IReadOnlyList<SelectionListDto>>>>
    where TQuery : GetLeftsBatchQuery<TRightKey, TLeftKey>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    private readonly IAssociationQueryService<TLeft, TRight, TLeftKey, TRightKey> _service;
    protected readonly ILogger Logger;

    protected GetLeftsBatchQueryHandler(
        IAssociationQueryService<TLeft, TRight, TLeftKey, TRightKey> service,
        ILogger logger)
    {
        _service = service;
        Logger = logger;
    }

    public virtual async Task<Result<Dictionary<TRightKey, IReadOnlyList<SelectionListDto>>>> Handle(
        TQuery request, CancellationToken ct)
    {
        var result = await _service.GetLeftsBatchAsync(request.RightIds, ct);
        return Result<Dictionary<TRightKey, IReadOnlyList<SelectionListDto>>>.Ok(result);
    }
}

public abstract class GetLeftsFullQueryHandler<TQuery, TLeft, TRight, TLeftKey, TRightKey, TLeftDto, TRightDto>
    : IRequestHandler<TQuery, Result<IReadOnlyList<TLeftDto>>>
    where TQuery : GetLeftsFullQuery<TRightKey, TLeftDto>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
    where TLeftDto : class
    where TRightDto : class
{
    private readonly IAssociationFullQueryService<TLeft, TRight, TLeftKey, TRightKey, TLeftDto, TRightDto> _service;
    protected readonly ILogger Logger;

    protected GetLeftsFullQueryHandler(
        IAssociationFullQueryService<TLeft, TRight, TLeftKey, TRightKey, TLeftDto, TRightDto> service,
        ILogger logger)
    {
        _service = service;
        Logger = logger;
    }

    public virtual async Task<Result<IReadOnlyList<TLeftDto>>> Handle(
        TQuery request, CancellationToken ct)
    {
        var result = await _service.GetLeftsFullAsync(request.RightId, ct);
        return Result<IReadOnlyList<TLeftDto>>.Ok(result);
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
        var list = await _service.GetLeftsAsync(request.RightId, ct);
        return Result<IList<SelectionListDto>>.Ok(list.ToList());
    }
}

public abstract class GetRightsBatchQueryHandler<TQuery, TLeft, TRight, TLeftKey, TRightKey>
    : IRequestHandler<TQuery, Result<Dictionary<TLeftKey, IReadOnlyList<SelectionListDto>>>>
    where TQuery : GetRightsBatchQuery<TLeftKey, TRightKey>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    private readonly IAssociationQueryService<TLeft, TRight, TLeftKey, TRightKey> _service;
    protected readonly ILogger Logger;

    protected GetRightsBatchQueryHandler(
        IAssociationQueryService<TLeft, TRight, TLeftKey, TRightKey> service,
        ILogger logger)
    {
        _service = service;
        Logger = logger;
    }

    public virtual async Task<Result<Dictionary<TLeftKey, IReadOnlyList<SelectionListDto>>>> Handle(
        TQuery request, CancellationToken ct)
    {
        var result = await _service.GetRightsBatchAsync(request.LeftIds, ct);
        return Result<Dictionary<TLeftKey, IReadOnlyList<SelectionListDto>>>.Ok(result);
    }
}