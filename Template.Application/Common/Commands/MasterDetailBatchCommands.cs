using MediatR;
using Core.Shared.Results;
using Template.Application.Abstractions;

namespace Template.Application.Common.Commands;

public abstract record MasterDetailBatchCreateCommand<TMasterKey, TDetailKey, TCreateCmd>(
    TMasterKey MasterId, List<TCreateCmd> Commands)
    : IRequest<BatchResult<TDetailKey>>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TCreateCmd : CreateCommand<TDetailKey>, IHasMasterId<TMasterKey>;

public abstract record MasterDetailBatchUpdateCommand<TMasterKey, TDetailKey, TUpdateCmd>(
    TMasterKey MasterId, List<TUpdateCmd> Commands)
    : IRequest<BatchResult<bool>>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TUpdateCmd : UpdateCommand<TDetailKey>, IHasMasterId<TMasterKey>;

public abstract record MasterDetailBatchDeleteCommand<TMasterKey, TDetailKey, TDeleteCmd>(
    TMasterKey MasterId, List<TDeleteCmd> Commands)
    : IRequest<BatchResult<bool>>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TDeleteCmd : DeleteCommand<TDetailKey>, IHasMasterId<TMasterKey>;