using MediatR;
using Core.Shared.DTOs;
using Core.Shared.Results;

namespace Template.Application.Common.Queries;

public abstract record GetRightsByLeftQuery<TKey>(TKey LeftId)
    : IRequest<Result<IList<SelectionListDto>>>
    where TKey : IEquatable<TKey>;

public abstract record GetLeftsByRightQuery<TKey>(TKey RightId)
    : IRequest<Result<IList<SelectionListDto>>>
    where TKey : IEquatable<TKey>;