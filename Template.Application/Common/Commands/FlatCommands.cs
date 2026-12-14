using MediatR;
using Core.Shared.Results;
using Template.Application.Abstractions;

namespace Template.Application.Common.Commands;

public abstract record CreateCommand<TKey> : IRequest<Result<TKey>>, ICreateCommand<TKey>
    where TKey : IEquatable<TKey>;

public abstract record UpdateCommand<TKey> : IRequest<Result<bool>>, IUpdateCommand<TKey>
    where TKey : IEquatable<TKey>
{
    public abstract TKey Id { get; init; }

    /// <summary>
    /// نسخه‌ای از خود با Id جدید. concrete باید پیاده کند:
    /// <c>public override UpdateCommand&lt;TKey&gt; WithId(TKey id) =&gt; this with { Id = id };</c>
    /// </summary>
    public abstract UpdateCommand<TKey> WithId(TKey id);
}

public abstract record DeleteCommand<TKey> : IRequest<Result<bool>>, IDeleteCommand<TKey>
    where TKey : IEquatable<TKey>
{
    public abstract TKey Id { get; init; }

    public abstract DeleteCommand<TKey> WithId(TKey id);
}