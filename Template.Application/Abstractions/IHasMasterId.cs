namespace Template.Application.Abstractions;

public interface IHasMasterId<TMasterKey> where TMasterKey : IEquatable<TMasterKey>
{
    TMasterKey MasterId { get; }
    IHasMasterId<TMasterKey> WithMasterId(TMasterKey masterId);
}