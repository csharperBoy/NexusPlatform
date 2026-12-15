using MediatR;
using Core.Shared.DTOs;
using Core.Shared.Results;

namespace Template.Application.Common.Queries;

public abstract record GetRightsByLeftQuery<TLeftKey>
    : IRequest<Result<IList<SelectionListDto>>>
    where TLeftKey : IEquatable<TLeftKey>
{
    public abstract TLeftKey LeftId { get; init; }
}

public abstract record GetRightsFullQuery<TLeftKey, TRightDto>
    : IRequest<Result<IReadOnlyList<TRightDto>>>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightDto : class
{
    public abstract TLeftKey LeftId { get; init; }
}
public abstract record GetLeftsByRightQuery<TRightKey>
    : IRequest<Result<IList<SelectionListDto>>>
    where TRightKey : IEquatable<TRightKey>
{
    public abstract TRightKey RightId { get; init; }
}