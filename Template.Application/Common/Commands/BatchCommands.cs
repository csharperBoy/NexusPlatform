using MediatR;
using Core.Shared.Results;

namespace Template.Application.Common.Commands;

public abstract record BatchCreateCommand<TKey, TCreateCmd>(List<TCreateCmd> Commands)
    : IRequest<BatchResult<TKey>>
    where TKey : IEquatable<TKey>
    where TCreateCmd : CreateCommand<TKey>;

public abstract record BatchUpdateCommand<TKey, TUpdateCmd>(List<TUpdateCmd> Commands)
    : IRequest<BatchResult<bool>>
    where TKey : IEquatable<TKey>
    where TUpdateCmd : UpdateCommand<TKey>;

public abstract record BatchDeleteCommand<TKey, TDeleteCmd>(List<TDeleteCmd> Commands)
    : IRequest<BatchResult<bool>>
    where TKey : IEquatable<TKey>
    where TDeleteCmd : DeleteCommand<TKey>;