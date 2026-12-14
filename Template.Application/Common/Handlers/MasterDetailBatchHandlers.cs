using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.Results;
using MediatR;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Domain.Abstractions;

namespace Template.Application.Common.Handlers;

public abstract class MasterDetailBatchCreateCommandHandler<TBatch, TCreateCmd, TDetail, TMasterKey, TDetailKey, TUpdateCmd, TDeleteCmd>
    : IRequestHandler<TBatch, BatchResult<TDetailKey>>
    where TBatch : MasterDetailBatchCreateCommand<TMasterKey, TDetailKey, TCreateCmd>
    where TCreateCmd : CreateMasterCommand<TMasterKey, TDetailKey>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TUpdateCmd : UpdateMasterCommand<TMasterKey, TDetailKey>
    where TDeleteCmd : DeleteMasterCommand<TMasterKey, TDetailKey>
{
    protected readonly IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd> Service;

    protected MasterDetailBatchCreateCommandHandler(
        IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd> service)
        => Service = service;

    public virtual async Task<BatchResult<TDetailKey>> Handle(TBatch request, CancellationToken ct)
    {
        var successMessages = new List<string>();
        var errors = new List<string>();
        var itemResults = new Dictionary<string, TDetailKey>();
        var itemErrors = new Dictionary<string, string>();

        foreach (var cmd in request.Commands)
        {
            var cmdWithMaster = (TCreateCmd)cmd.WithMasterId(request.MasterId);
            var key = DescribeCommand(cmdWithMaster);
            try
            {
                var newId = await Service.CreateAsync(cmdWithMaster, ct);
                itemResults[key] = newId;
                successMessages.Add($"✅ {key} ثبت شد.");
            }
            catch (Exception ex)
            {
                errors.Add($"❌ ثبت {key} ناموفق: {ex.Message}");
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

    protected virtual string DescribeCommand(TCreateCmd cmd) => typeof(TCreateCmd).Name;
}

public abstract class MasterDetailBatchUpdateCommandHandler<TBatch, TUpdateCmd, TDetail, TMasterKey, TDetailKey, TCreateCmd, TDeleteCmd>
    : IRequestHandler<TBatch, BatchResult<bool>>
    where TBatch : MasterDetailBatchUpdateCommand<TMasterKey, TDetailKey, TUpdateCmd>
    where TUpdateCmd : UpdateMasterCommand<TMasterKey, TDetailKey>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TCreateCmd : CreateMasterCommand<TMasterKey, TDetailKey>
    where TDeleteCmd : DeleteMasterCommand<TMasterKey, TDetailKey>
{
    protected readonly IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd> Service;

    protected MasterDetailBatchUpdateCommandHandler(
        IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd> service)
        => Service = service;

    public virtual async Task<BatchResult<bool>> Handle(TBatch request, CancellationToken ct)
    {
        var successMessages = new List<string>();
        var errors = new List<string>();
        var itemResults = new Dictionary<string, bool>();
        var itemErrors = new Dictionary<string, string>();

        foreach (var cmd in request.Commands)
        {
            var cmdWithMaster = (TUpdateCmd)cmd.WithMasterAndId(request.MasterId, cmd.Id);
            var key = DescribeCommand(cmdWithMaster);
            try
            {
                var changed = await Service.UpdateAsync(cmdWithMaster, ct);
                itemResults[key] = true;
                if (changed) successMessages.Add($"✏️ {key} بروزرسانی شد.");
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

    protected virtual string DescribeCommand(TUpdateCmd cmd) => cmd.Id.ToString()!;
}

public abstract class MasterDetailBatchDeleteCommandHandler<TBatch, TDeleteCmd, TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd>
    : IRequestHandler<TBatch, BatchResult<bool>>
    where TBatch : MasterDetailBatchDeleteCommand<TMasterKey, TDetailKey, TDeleteCmd>
    where TDeleteCmd : DeleteMasterCommand<TMasterKey, TDetailKey>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TCreateCmd : CreateMasterCommand<TMasterKey, TDetailKey>
    where TUpdateCmd : UpdateMasterCommand<TMasterKey, TDetailKey>
{
    protected readonly IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd> Service;

    protected MasterDetailBatchDeleteCommandHandler(
        IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd> service)
        => Service = service;

    public virtual async Task<BatchResult<bool>> Handle(TBatch request, CancellationToken ct)
    {
        var successMessages = new List<string>();
        var errors = new List<string>();
        var itemResults = new Dictionary<string, bool>();
        var itemErrors = new Dictionary<string, string>();

        foreach (var cmd in request.Commands)
        {
            var cmdWithMaster = (TDeleteCmd)cmd.WithMasterAndId(request.MasterId, cmd.Id);
            var key = cmd.Id.ToString()!;
            try
            {
                await Service.DeleteAsync(cmdWithMaster, ct);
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
}