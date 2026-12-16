using Core.Shared.DTOs;
using Core.Shared.Results;
using MediatR;

namespace Template.Application.Common.Queries;

public abstract record GetLeftsBatchQuery<TRightKey, TLeftKey>
    : IRequest<Result<Dictionary<TRightKey, IReadOnlyList<SelectionListDto>>>>
    where TRightKey : IEquatable<TRightKey>
    where TLeftKey : IEquatable<TLeftKey>
{
    public abstract IReadOnlyList<TRightKey> RightIds { get; init; }
}