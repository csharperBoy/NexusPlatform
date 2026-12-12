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

    protected override Task<List<TCreateCmd>> PrepareCommandsAsync(
        List<TCreateCmd> commands, CancellationToken ct)
    {
        var cycleError = DetectCycle(commands);
        if (cycleError != null)
            throw new InvalidOperationException(cycleError);

        return Task.FromResult(TopologicalSort(commands));
    }

    protected override Task<TCreateCmd> BeforeCreateAsync(
        TCreateCmd cmd, Dictionary<string, TKey> tempToReal, CancellationToken ct)
    {
        var parentRef = cmd.GetParentRef();
        if (string.IsNullOrWhiteSpace(parentRef))
            return Task.FromResult(cmd);

        if (TryParseKey(parentRef, out var realKey))
            return Task.FromResult((TCreateCmd)cmd.WithParentRef(realKey.ToString()));

        if (tempToReal.TryGetValue(parentRef, out var mappedKey))
            return Task.FromResult((TCreateCmd)cmd.WithParentRef(mappedKey.ToString()));

        return Task.FromResult((TCreateCmd)cmd.WithParentRef(null));
    }

    protected override string? GetClientTempId(TCreateCmd cmd) => cmd.GetClientTempId();

    // ─── Cycle detection (DFS) ───
    private string? DetectCycle(List<TCreateCmd> commands)
    {
        var tempIdToParentRef = new Dictionary<string, string?>(StringComparer.Ordinal);
        foreach (var cmd in commands)
        {
            var tempId = GetClientTempId(cmd);
            if (!string.IsNullOrEmpty(tempId))
                tempIdToParentRef[tempId!] = cmd.GetParentRef();
        }

        foreach (var startId in tempIdToParentRef.Keys)
        {
            var visited = new HashSet<string>(StringComparer.Ordinal);
            var current = startId;
            while (!string.IsNullOrEmpty(current) &&
                   tempIdToParentRef.TryGetValue(current!, out var parentRef))
            {
                if (!visited.Add(current!))
                    return $"Cycle detected in batch: {string.Join(" → ", visited)} → {current}.";
                current = parentRef;
            }
        }

        return null;
    }

    // ─── Topological sort (parents before children) ───
    private static List<TCreateCmd> TopologicalSort(List<TCreateCmd> commands)
    {
        var tempIdToCmd = new Dictionary<string, TCreateCmd>(StringComparer.Ordinal);
        foreach (var cmd in commands)
        {
            var tempId = cmd.GetClientTempId();
            if (!string.IsNullOrEmpty(tempId))
                tempIdToCmd[tempId!] = cmd;
        }

        var result = new List<TCreateCmd>(commands.Count);
        var processed = new HashSet<string>(StringComparer.Ordinal);

        void Visit(TCreateCmd cmd)
        {
            var tempId = cmd.GetClientTempId();
            if (!string.IsNullOrEmpty(tempId))
            {
                if (!processed.Add(tempId!)) return;

                var parentRef = cmd.GetParentRef();
                if (!string.IsNullOrEmpty(parentRef) && tempIdToCmd.TryGetValue(parentRef!, out var parentCmd))
                    Visit(parentCmd);
            }
            result.Add(cmd);
        }

        foreach (var cmd in commands)
            Visit(cmd);

        return result;
    }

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
        key = default!; return false;
    }
}