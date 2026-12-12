using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.Results;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Domain.Abstractions;

namespace Template.Application.Common.Handlers;

public abstract class MasterDetailBatchCreateCommandHandler<TBatch, TCreateCmd, TDetail, TMasterKey, TDetailKey, TUpdateCmd, TDeleteCmd>
    : IRequestHandler<TBatch, BatchResult<TDetailKey>>
    where TBatch : MasterDetailBatchCreateCommand<TMasterKey, TDetailKey, TCreateCmd>
    where TCreateCmd : CreateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TUpdateCmd : UpdateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TDeleteCmd : DeleteCommand<TDetailKey>, IHasMasterId<TMasterKey>
{
    protected readonly IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd> Service;
    protected readonly ILogger Logger;

    protected MasterDetailBatchCreateCommandHandler(
        IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd> service,
        ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<BatchResult<TDetailKey>> Handle(TBatch request, CancellationToken ct)
    {
        var successMessages = new List<string>();
        var errors = new List<string>();
        var itemResults = new Dictionary<string, TDetailKey>();
        var itemErrors = new Dictionary<string, string>();

        try
        {
            foreach (var original in request.Commands)
            {
                var cmd = WithMasterId(original, request.MasterId);
                var key = DescribeCommand(cmd);
                try
                {
                    var newId = await Service.CreateAsync(cmd, ct);
                    itemResults[key] = newId;
                    successMessages.Add($"✅ {key} با موفقیت ثبت شد.");
                }
                catch (Exception ex)
                {
                    errors.Add($"❌ ثبت {key} ناموفق بود: {ex.Message}");
                    itemErrors[key] = ex.Message;
                }
            }

            await Service.SaveAsync(ct);

            var status = errors.Count == 0 ? BatchStatus.AllSucceeded
                       : itemResults.Count == 0 ? BatchStatus.AllFailed
                       : BatchStatus.PartialSuccess;

            return new BatchResult<TDetailKey>(
                Succeeded: errors.Count == 0 || itemResults.Count > 0,
                SuccessMessages: successMessages,
                Errors: errors,
                Status: status,
                ItemResults: itemResults,
                ItemErrors: itemErrors);
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Critical failure during master-detail batch create");
            return BatchResult<TDetailKey>.Fail(ex.Message);
        }
    }

    protected abstract TCreateCmd WithMasterId(TCreateCmd cmd, TMasterKey masterId);
    protected abstract string DescribeCommand(TCreateCmd cmd);
}

public abstract class MasterDetailBatchUpdateCommandHandler<TBatch, TUpdateCmd, TDetail, TMasterKey, TDetailKey, TCreateCmd, TDeleteCmd>
    : IRequestHandler<TBatch, BatchResult<bool>>
    where TBatch : MasterDetailBatchUpdateCommand<TMasterKey, TDetailKey, TUpdateCmd>
    where TUpdateCmd : UpdateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TCreateCmd : CreateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TDeleteCmd : DeleteCommand<TDetailKey>, IHasMasterId<TMasterKey>
{
    protected readonly IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd> Service;
    protected readonly ILogger Logger;

    protected MasterDetailBatchUpdateCommandHandler(
        IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd> service,
        ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<BatchResult<bool>> Handle(TBatch request, CancellationToken ct)
    {
        var successMessages = new List<string>();
        var errors = new List<string>();
        var itemResults = new Dictionary<string, bool>();
        var itemErrors = new Dictionary<string, string>();

        try
        {
            foreach (var original in request.Commands)
            {
                var cmd = WithMasterId(original, request.MasterId);
                var key = cmd.Id.ToString()!;
                try
                {
                    var changed = await Service.UpdateAsync(cmd, ct);
                    itemResults[key] = true;
                    if (changed) successMessages.Add($"✏️ {DescribeCommand(cmd)} بروزرسانی شد.");
                }
                catch (Exception ex)
                {
                    itemResults[key] = false;
                    itemErrors[key] = ex.Message;
                    errors.Add($"❌ بروزرسانی {key} ناموفق: {ex.Message}");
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
            Logger.LogError(ex, "Critical failure during master-detail batch update");
            return BatchResult<bool>.Fail(ex.Message);
        }
    }

    protected abstract TUpdateCmd WithMasterId(TUpdateCmd cmd, TMasterKey masterId);
    protected abstract string DescribeCommand(TUpdateCmd cmd);
}

public abstract class MasterDetailBatchDeleteCommandHandler<TBatch, TDeleteCmd, TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd>
    : IRequestHandler<TBatch, BatchResult<bool>>
    where TBatch : MasterDetailBatchDeleteCommand<TMasterKey, TDetailKey, TDeleteCmd>
    where TDeleteCmd : DeleteCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TCreateCmd : CreateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TUpdateCmd : UpdateCommand<TDetailKey>, IHasMasterId<TMasterKey>
{
    protected readonly IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd> Service;
    protected readonly ILogger Logger;

    protected MasterDetailBatchDeleteCommandHandler(
        IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd> service,
        ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<BatchResult<bool>> Handle(TBatch request, CancellationToken ct)
    {
        var successMessages = new List<string>();
        var errors = new List<string>();
        var itemResults = new Dictionary<string, bool>();
        var itemErrors = new Dictionary<string, string>();

        try
        {
            foreach (var original in request.Commands)
            {
                var cmd = WithMasterId(original, request.MasterId);
                var key = cmd.Id.ToString()!;
                try
                {
                    await Service.DeleteAsync(cmd, ct);
                    itemResults[key] = true;
                    successMessages.Add($"🗑️ {key} حذف شد.");
                }
                catch (Exception ex)
                {
                    itemResults[key] = false;
                    itemErrors[key] = ex.Message;
                    errors.Add($"❌ حذف {key} ناموفق: {ex.Message}");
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
            Logger.LogError(ex, "Critical failure during master-detail batch delete");
            return BatchResult<bool>.Fail(ex.Message);
        }
    }

    protected abstract TDeleteCmd WithMasterId(TDeleteCmd cmd, TMasterKey masterId);
}