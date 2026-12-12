using MediatR;
using Core.Shared.Results;

namespace Template.Application.Common.Queries;

public abstract record GetSingleQuery<TDto, TKey>(TKey Id)
    : IRequest<Result<TDto?>>
    where TDto : class
    where TKey : IEquatable<TKey>;