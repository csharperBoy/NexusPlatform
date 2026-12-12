using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.Results;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;

namespace Template.Application.Common.Handlers;

public abstract class BatchCreateCommandHandler<TBatchCmd, TCreateCmd, TEntity, TKey, TUpdateCmd>
    : IRequestHandler<TBatchCmd, BatchResult<TKey>>
    where TBatchCmd : BatchCreateCommand<TKey, TCreateCmd>
    where TCreateCmd : CreateCommand<TKey>
    where TEntity : BaseEntity
    where TKey : IEquatable<TKey>
    where TUpdateCmd : UpdateCommand<TKey>
{
    protected readonly IFlatCommandService<TEntity, TKey, TCreateCmd, TUpdateCmd> Service;
    protected readonly ILogger Logger;

    protected BatchCreateCommandHandler(
        IFlatCommandService<TEntity, TKey, TCreateCmd, TUpdateCmd> service,
        ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    // Hook برای سناریوهای خاص (مثلاً Category با ClientTempId)
    protected virtual Task<TCreateCmd> BeforeCreateAsync(TCreateCmd cmd,
        Dictionary<string, TKey> tempToReal, CancellationToken ct)
        => Task.FromResult(cmd);

    protected virtual void AfterCreate(TCreateCmd cmd, TKey id, Dictionary<string, TKey> tempToReal) { }

    protected virtual string? GetClientTempId(TCreateCmd cmd) => null;

    protected virtual string DescribeCommand(TCreateCmd cmd) => typeof(TCreateCmd).Name;

    protected virtual Task<List<TCreateCmd>> PrepareCommandsAsync(
    List<TCreateCmd> commands, CancellationToken ct)
    => Task.FromResult(commands);

    public virtual async Task<BatchResult<TKey>> Handle(TBatchCmd request, CancellationToken ct)
    {
        var successMessages = new List<string>();
        var errors = new List<string>();
        var itemResults = new Dictionary<string, TKey>();
        var itemErrors = new Dictionary<string, string>();
        var tempToReal = new Dictionary<string, TKey>();

        try
        {
            var sortedCommands = await PrepareCommandsAsync(request.Commands, ct);

            foreach (var original in sortedCommands)
            {
                var tempKey = GetClientTempId(original);
                var cmd = await BeforeCreateAsync(original, tempToReal, ct);

                try
                {
                    var newId = await Service.CreateAsync(cmd, ct);
                    if (!string.IsNullOrEmpty(tempKey))
                    {
                        tempToReal[tempKey!] = newId;
                        itemResults[tempKey!] = newId;
                    }
                    AfterCreate(cmd, newId, tempToReal);
                    successMessages.Add($"✅ {DescribeCommand(cmd)} با موفقیت ثبت شد.");
                }
                catch (Exception ex)
                {
                    errors.Add($"❌ ثبت {DescribeCommand(cmd)} ناموفق بود: {ex.Message}");
                    if (!string.IsNullOrEmpty(tempKey)) itemErrors[tempKey!] = ex.Message;
                }
            }

            await Service.SaveAsync(ct);

            var status = errors.Count == 0 ? BatchStatus.AllSucceeded
                       : itemResults.Count == 0 ? BatchStatus.AllFailed
                       : BatchStatus.PartialSuccess;

            return new BatchResult<TKey>(
                Succeeded: errors.Count == 0 || itemResults.Count > 0,
                SuccessMessages: successMessages,
                Errors: errors,
                Status: status,
                ItemResults: itemResults,
                ItemErrors: itemErrors);
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Critical failure during batch create");
            return BatchResult<TKey>.Fail(ex.Message);
        }
    }
}

public abstract class BatchUpdateCommandHandler<TBatchCmd, TUpdateCmd, TEntity, TKey, TCreateCmd>
    : IRequestHandler<TBatchCmd, BatchResult<bool>>
    where TBatchCmd : BatchUpdateCommand<TKey, TUpdateCmd>
    where TUpdateCmd : UpdateCommand<TKey>
    where TEntity : BaseEntity
    where TKey : IEquatable<TKey>
    where TCreateCmd : CreateCommand<TKey>
{
    protected readonly IFlatCommandService<TEntity, TKey, TCreateCmd, TUpdateCmd> Service;
    protected readonly ILogger Logger;

    protected BatchUpdateCommandHandler(
        IFlatCommandService<TEntity, TKey, TCreateCmd, TUpdateCmd> service,
        ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<BatchResult<bool>> Handle(TBatchCmd request, CancellationToken ct)
    {
        var successMessages = new List<string>();
        var errors = new List<string>();
        var itemResults = new Dictionary<string, bool>();
        var itemErrors = new Dictionary<string, string>();

        try
        {
            foreach (var cmd in request.Commands)
            {
                var key = cmd.Id.ToString()!;
                try
                {
                    var changed = await Service.UpdateAsync(cmd, ct);
                    itemResults[key] = true;
                    if (changed) successMessages.Add($"✏️ رکورد {key} بروزرسانی شد.");
                }
                catch (Exception ex)
                {
                    itemResults[key] = false;
                    itemErrors[key] = ex.Message;
                    errors.Add($"❌ بروزرسانی رکورد {key} ناموفق: {ex.Message}");
                }
            }

            await Service.SaveAsync(ct);

            var status = errors.Count == 0 ? BatchStatus.AllSucceeded
                       : itemResults.Values.All(v => !v) ? BatchStatus.AllFailed
                       : BatchStatus.PartialSuccess;

            return new BatchResult<bool>(
                Succeeded: status != BatchStatus.AllFailed,
                SuccessMessages: successMessages,
                Errors: errors,
                Status: status,
                ItemResults: itemResults,
                ItemErrors: itemErrors);
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Critical failure during batch update");
            return BatchResult<bool>.Fail(ex.Message);
        }
    }
}

public abstract class BatchDeleteCommandHandler<TBatchCmd, TDeleteCmd, TEntity, TKey, TCreateCmd, TUpdateCmd>
    : IRequestHandler<TBatchCmd, BatchResult<bool>>
    where TBatchCmd : BatchDeleteCommand<TKey, TDeleteCmd>
    where TDeleteCmd : DeleteCommand<TKey>
    where TEntity : BaseEntity
    where TKey : IEquatable<TKey>
    where TCreateCmd : CreateCommand<TKey>
    where TUpdateCmd : UpdateCommand<TKey>
{
    protected readonly IFlatCommandService<TEntity, TKey, TCreateCmd, TUpdateCmd> Service;
    protected readonly ILogger Logger;

    protected BatchDeleteCommandHandler(
        IFlatCommandService<TEntity, TKey, TCreateCmd, TUpdateCmd> service,
        ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<BatchResult<bool>> Handle(TBatchCmd request, CancellationToken ct)
    {
        var successMessages = new List<string>();
        var errors = new List<string>();
        var itemResults = new Dictionary<string, bool>();
        var itemErrors = new Dictionary<string, string>();

        try
        {
            foreach (var cmd in request.Commands)
            {
                var key = cmd.Id.ToString()!;
                try
                {
                    await Service.DeleteAsync(cmd.Id, ct);
                    itemResults[key] = true;
                    successMessages.Add($"🗑️ رکورد {key} حذف شد.");
                }
                catch (Exception ex)
                {
                    itemResults[key] = false;
                    itemErrors[key] = ex.Message;
                    errors.Add($"❌ حذف رکورد {key} ناموفق: {ex.Message}");
                }
            }

            await Service.SaveAsync(ct);

            var status = errors.Count == 0 ? BatchStatus.AllSucceeded
                       : itemResults.Values.All(v => !v) ? BatchStatus.AllFailed
                       : BatchStatus.PartialSuccess;

            return new BatchResult<bool>(
                Succeeded: status != BatchStatus.AllFailed,
                SuccessMessages: successMessages,
                Errors: errors,
                Status: status,
                ItemResults: itemResults,
                ItemErrors: itemErrors);
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Critical failure during batch delete");
            return BatchResult<bool>.Fail(ex.Message);
        }
    }
}