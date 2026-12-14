using MediatR;
using Core.Shared.Results;

namespace Template.Application.Common.Commands;

public abstract record MasterDetailBatchCreateCommand<TMasterKey, TDetailKey, TCreateCmd>
    : IRequest<BatchResult<TDetailKey>>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TCreateCmd : CreateMasterCommand<TMasterKey, TDetailKey>
{
    public abstract TMasterKey MasterId { get; init; }
    public abstract List<TCreateCmd> Commands { get; init; }
    public abstract MasterDetailBatchCreateCommand<TMasterKey, TDetailKey, TCreateCmd> WithMasterId(TMasterKey masterId);
}

public abstract record MasterDetailBatchUpdateCommand<TMasterKey, TDetailKey, TUpdateCmd>
    : IRequest<BatchResult<bool>>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TUpdateCmd : UpdateMasterCommand<TMasterKey, TDetailKey>
{
    public abstract TMasterKey MasterId { get; init; }
    public abstract List<TUpdateCmd> Commands { get; init; }
    public abstract MasterDetailBatchUpdateCommand<TMasterKey, TDetailKey, TUpdateCmd> WithMasterId(TMasterKey masterId);
}

public abstract record MasterDetailBatchDeleteCommand<TMasterKey, TDetailKey, TDeleteCmd>
    : IRequest<BatchResult<bool>>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TDeleteCmd : DeleteMasterCommand<TMasterKey, TDetailKey>
{
    public abstract TMasterKey MasterId { get; init; }
    public abstract List<TDeleteCmd> Commands { get; init; }
    public abstract MasterDetailBatchDeleteCommand<TMasterKey, TDetailKey, TDeleteCmd> WithMasterId(TMasterKey masterId);
}