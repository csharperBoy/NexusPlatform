using Core.Shared.DTOs;
using Core.Shared.Results;
using MediatR;

namespace Template.Application.Common.Queries;

public abstract record GetRightsBatchQuery<TLeftKey, TRightKey>
    : IRequest<Result<Dictionary<TLeftKey, IReadOnlyList<SelectionListDto>>>>
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    public abstract IReadOnlyList<TLeftKey> LeftIds { get; init; }
}