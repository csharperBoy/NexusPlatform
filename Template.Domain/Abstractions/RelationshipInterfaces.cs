namespace Template.Domain.Abstractions;

/// <summary>
/// الگوی Association برای ارتباط M:N. هر طرف مستقل است.
/// </summary>
public interface IAssociationEntity<TLeft, TRight, TKey>
    where TLeft : class
    where TRight : class
    where TKey : IEquatable<TKey>
{
    TKey GetLeftId();
    TKey GetRightId();
    void SetLeftId(TKey id);
    void SetRightId(TKey id);
}

/// <summary>
/// الگوی Detail برای ارتباط 1:N. Detail بدون Master معنا ندارد.
/// </summary>
public interface IDetailEntity<TKey> where TKey : IEquatable<TKey>
{
    TKey GetMasterId();
    void SetMasterId(TKey id);
}