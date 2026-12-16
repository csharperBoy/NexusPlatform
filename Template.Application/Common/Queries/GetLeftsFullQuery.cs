using Core.Shared.Results;
using MediatR;

namespace Template.Application.Common.Queries;

public abstract record GetLeftsFullQuery<TRightKey, TLeftDto>
    : IRequest<Result<IReadOnlyList<TLeftDto>>>
    where TRightKey : IEquatable<TRightKey>
    where TLeftDto : class
{
    public abstract TRightKey RightId { get; init; }
}