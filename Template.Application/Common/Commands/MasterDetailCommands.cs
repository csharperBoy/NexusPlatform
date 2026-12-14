using Template.Application.Abstractions;

namespace Template.Application.Common.Commands;

public abstract record CreateMasterCommand<TMasterKey, TDetailKey>
    : CreateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
{
    public abstract TMasterKey MasterId { get; init; }
    public abstract CreateMasterCommand<TMasterKey, TDetailKey> WithMasterId(TMasterKey masterId);

    IHasMasterId<TMasterKey> IHasMasterId<TMasterKey>.WithMasterId(TMasterKey masterId)
        => WithMasterId(masterId);
}

public abstract record UpdateMasterCommand<TMasterKey, TDetailKey>
    : UpdateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
{
    public abstract TMasterKey MasterId { get; init; }
    public abstract UpdateMasterCommand<TMasterKey, TDetailKey> WithMasterAndId(TMasterKey masterId, TDetailKey id);

    IHasMasterId<TMasterKey> IHasMasterId<TMasterKey>.WithMasterId(TMasterKey masterId)
        => throw new NotSupportedException(
            "UpdateMasterCommand requires both MasterId and Id. Use WithMasterAndId.");
}

public abstract record DeleteMasterCommand<TMasterKey, TDetailKey>
    : DeleteCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
{
    public abstract TMasterKey MasterId { get; init; }
    public abstract DeleteMasterCommand<TMasterKey, TDetailKey> WithMasterAndId(TMasterKey masterId, TDetailKey id);

    IHasMasterId<TMasterKey> IHasMasterId<TMasterKey>.WithMasterId(TMasterKey masterId)
        => throw new NotSupportedException(
            "DeleteMasterCommand requires both MasterId and Id. Use WithMasterAndId.");
}