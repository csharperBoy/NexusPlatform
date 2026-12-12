namespace Template.Domain.Abstractions;

/// <summary>
/// الگوی Association برای ارتباط M:N. هر طرف مستقل است.
/// TLeftKey و TRightKey از هم جدا هستند (مثلاً User=int, Indicator=Guid).
/// </summary>
public interface IAssociationEntity<TLeft, TRight, TLeftKey, TRightKey>
    where TLeft : class
    where TRight : class
    where TLeftKey : IEquatable<TLeftKey>
    where TRightKey : IEquatable<TRightKey>
{
    TLeftKey GetLeftId();
    TRightKey GetRightId();
    void SetLeftId(TLeftKey id);
    void SetRightId(TRightKey id);
}

/// <summary>
/// الگوی Detail برای ارتباط 1:N. Detail بدون Master معنا ندارد.
/// </summary>
public interface IDetailEntity<TMasterKey> where TMasterKey : IEquatable<TMasterKey>
{
    TMasterKey GetMasterId();
    void SetMasterId(TMasterKey id);
}