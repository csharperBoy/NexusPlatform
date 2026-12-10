using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;

namespace Template.Application.Common.Handlers;

public abstract class BatchCreateTreeCommandHandler<TBatchCmd, TCreateCmd, TEntity, TKey, TUpdateCmd>
    : BatchCreateCommandHandler<TBatchCmd, TCreateCmd, TEntity, TKey, TUpdateCmd>
    where TBatchCmd : BatchCreateCommand<TKey, TCreateCmd>
    where TCreateCmd : CreateTreeCommand<TKey>
    where TEntity : BaseEntity
    where TKey : IEquatable<TKey>
    where TUpdateCmd : UpdateCommand<TKey>
{
    protected BatchCreateTreeCommandHandler(
        IFlatCommandService<TEntity, TKey, TCreateCmd, TUpdateCmd> service,
        ILogger logger) : base(service, logger) { }

    protected override Task<TCreateCmd> BeforeCreateAsync(
        TCreateCmd cmd, Dictionary<string, TKey> tempToReal, CancellationToken ct)
    {
        var parentRef = cmd.GetParentRef();
        if (string.IsNullOrWhiteSpace(parentRef))
            return Task.FromResult(cmd);

        // 1. اگر GUID/عدد واقعی است → همان
        if (TryParseKey(parentRef, out var realKey))
            return Task.FromResult((TCreateCmd)cmd.WithParentRef(realKey.ToString()));

        // 2. اگر در batch قبلاً ساخته شده → map
        if (tempToReal.TryGetValue(parentRef, out var mappedKey))
            return Task.FromResult((TCreateCmd)cmd.WithParentRef(mappedKey.ToString()));

        // 3. پیدا نشد → ریشه (null)
        return Task.FromResult((TCreateCmd)cmd.WithParentRef(null));
    }

    protected override string? GetClientTempId(TCreateCmd cmd) => cmd.GetClientTempId();

    private static bool TryParseKey(string value, out TKey key)
    {
        if (typeof(TKey) == typeof(Guid))
        {
            if (Guid.TryParse(value, out var g)) { key = (TKey)(object)g; return true; }
            key = default!; return false;
        }
        if (typeof(TKey) == typeof(int))
        {
            if (int.TryParse(value, out var i)) { key = (TKey)(object)i; return true; }
            key = default!; return false;
        }
        if (typeof(TKey) == typeof(long))
        {
            if (long.TryParse(value, out var l)) { key = (TKey)(object)l; return true; }
            key = default!; return false;
        }
        // برای انواع دیگر، subclass می‌تواند override کند
        key = default!; return false;
    }
}