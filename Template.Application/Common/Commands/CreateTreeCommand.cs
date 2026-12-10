namespace Template.Application.Common.Commands;

/// <summary>
/// Base برای Create command موجودیت‌های Tree که در batch نیاز به tempId resolution دارند.
/// </summary>
public abstract record CreateTreeCommand<TKey> : CreateCommand<TKey>
    where TKey : IEquatable<TKey>
{
    public abstract string? GetParentRef();
    public abstract string? GetClientTempId();
    public abstract CreateTreeCommand<TKey> WithParentRef(string? parentRef);
}