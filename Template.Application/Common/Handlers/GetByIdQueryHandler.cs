using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.Results;
using MediatR;
using Template.Application.Abstractions;
using Template.Application.Common.Queries;

namespace Template.Application.Common.Handlers;

public class GetByIdQueryHandler<TEntity, TDto, TKey>
    : IRequestHandler<GetByIdQuery<TDto, TKey>, Result<TDto?>>
    where TEntity : BaseEntity
    where TDto : class
    where TKey : IEquatable<TKey>
{
    private readonly IFlatQueryService<TEntity, TDto, TKey> _service;

    public GetByIdQueryHandler(IFlatQueryService<TEntity, TDto, TKey> service) => _service = service;

    public async Task<Result<TDto?>> Handle(GetByIdQuery<TDto, TKey> request, CancellationToken ct)
        => Result<TDto?>.Ok(await _service.GetSingleAsync(request.Id, ct));
}