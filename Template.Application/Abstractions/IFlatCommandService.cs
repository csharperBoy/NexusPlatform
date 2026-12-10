using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;

namespace Template.Application.Abstractions;

/// <summary>
/// قرارداد سرویس دستورات برای موجودیت‌های Flat / Tree.
/// هر سرویس concrete فقط از این interface ارث‌بری می‌کند.
/// </summary>
public interface IFlatCommandService<TEntity, TKey, TCreateCmd, TUpdateCmd>
    where TEntity : BaseEntity
    where TKey : IEquatable<TKey>
    where TCreateCmd : ICreateCommand<TKey>
    where TUpdateCmd : IUpdateCommand<TKey>
{
    Task<TKey> CreateAsync(TCreateCmd cmd, CancellationToken ct = default);
    Task<bool> UpdateAsync(TUpdateCmd cmd, CancellationToken ct = default);
    Task DeleteAsync(TKey id, CancellationToken ct = default);
    Task SaveAsync(CancellationToken ct = default);
}

public interface ICreateCommand<TKey> where TKey : IEquatable<TKey> { }
public interface IUpdateCommand<TKey> where TKey : IEquatable<TKey> { TKey Id { get; } }
public interface IDeleteCommand<TKey> where TKey : IEquatable<TKey> { TKey Id { get; } }