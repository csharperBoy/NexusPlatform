using MediatR;
using Core.Shared.Results;

namespace Template.Application.Common.Handlers;

public abstract class GetSingleQueryHandler<TQuery, TDto>
    : IRequestHandler<TQuery, Result<TDto?>>
    where TQuery : IRequest<Result<TDto?>>
    where TDto : class
{
    public virtual async Task<Result<TDto?>> Handle(TQuery request, CancellationToken ct)
        => Result<TDto?>.Ok(await ExecuteAsync(request, ct));

    protected abstract Task<TDto?> ExecuteAsync(TQuery request, CancellationToken ct);
}