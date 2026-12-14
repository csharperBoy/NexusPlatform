using MediatR;
using Core.Shared.Results;

namespace Template.Application.Common.Queries;

public record GetByIdQuery<TDto, TKey>(TKey Id) : IRequest<Result<TDto?>>
    where TDto : class
    where TKey : IEquatable<TKey>;