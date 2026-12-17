using Core.Shared.Results;
using MediatR;

namespace Template.Application.Common.Queries;

public abstract record GetMasterDetailBatchQuery<TMasterKey, TDetailDto>
    : IRequest<Result<Dictionary<TMasterKey, IReadOnlyList<TDetailDto>>>>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailDto : class
{
    public abstract IReadOnlyList<TMasterKey> MasterIds { get; init; }
}