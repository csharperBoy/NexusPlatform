using Core.Shared.Enums.Authorization;
using Core.Shared.Results;
using EPM.Application.Abstractions.IndicatorValuePermissions;
using MediatR;
using Microsoft.Extensions.Logging;

namespace EPM.Application.Commands.IndicatorValuePermissions;

// ═══════════════════════════════════════════════════════════
//  BatchCreate
// ═══════════════════════════════════════════════════════════

public record BatchCreateIndicatorValuePermissionsCommand(
    List<CreateIndicatorValuePermissionCommand> Commands)
    : IRequest<BatchResult<string>>;

public class BatchCreateIndicatorValuePermissionsCommandHandler
    : IRequestHandler<BatchCreateIndicatorValuePermissionsCommand, BatchResult<string>>
{
    private readonly IIndicatorValuePermissionService _service;
    private readonly ILogger<BatchCreateIndicatorValuePermissionsCommandHandler> _logger;

    public BatchCreateIndicatorValuePermissionsCommandHandler(
        IIndicatorValuePermissionService service,
        ILogger<BatchCreateIndicatorValuePermissionsCommandHandler> logger)
    {
        _service = service;
        _logger = logger;
    }

    public async Task<BatchResult<string>> Handle(
        BatchCreateIndicatorValuePermissionsCommand request, CancellationToken ct)
    {
        var successMessages = new List<string>();
        var errors = new List<string>();
        var itemResults = new Dictionary<string, string>();
        var itemErrors = new Dictionary<string, string>();

        try
        {
            foreach (var cmd in request.Commands)
            {
                var tempKey = cmd.ClientTempId ?? string.Empty;
                try
                {
                    var id = await _service.CreateAsync(cmd, ct);
                    if (!string.IsNullOrEmpty(tempKey))
                        itemResults[tempKey] = id.ToString();

                    successMessages.Add(
                        $"✅ مجوز برای گیرنده {cmd.AssigneeId} ثبت شد.");
                }
                catch (Exception ex)
                {
                    errors.Add($"❌ ثبت مجوز ناموفق: {ex.Message}");
                    if (!string.IsNullOrEmpty(tempKey))
                        itemErrors[tempKey] = ex.Message;
                }
            }

            var status = errors.Count == 0
                ? BatchStatus.AllSucceeded
                : itemResults.Count == 0
                    ? BatchStatus.AllFailed
                    : BatchStatus.PartialSuccess;

            return new BatchResult<string>(
                Succeeded: errors.Count == 0 || itemResults.Count > 0,
                SuccessMessages: successMessages,
                Errors: errors,
                Status: status,
                ItemResults: itemResults,
                ItemErrors: itemErrors);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Critical failure during batch create");
            return BatchResult<string>.Fail(ex.Message);
        }
    }
}

// ═══════════════════════════════════════════════════════════
//  BatchUpdate
// ═══════════════════════════════════════════════════════════

public record BatchUpdateIndicatorValuePermissionsCommand(
    List<UpdateIndicatorValuePermissionCommand> Commands)
    : IRequest<BatchResult<bool>>;

public class BatchUpdateIndicatorValuePermissionsCommandHandler
    : IRequestHandler<BatchUpdateIndicatorValuePermissionsCommand, BatchResult<bool>>
{
    private readonly IIndicatorValuePermissionService _service;
    private readonly ILogger<BatchUpdateIndicatorValuePermissionsCommandHandler> _logger;

    public BatchUpdateIndicatorValuePermissionsCommandHandler(
        IIndicatorValuePermissionService service,
        ILogger<BatchUpdateIndicatorValuePermissionsCommandHandler> logger)
    {
        _service = service;
        _logger = logger;
    }

    public async Task<BatchResult<bool>> Handle(
        BatchUpdateIndicatorValuePermissionsCommand request, CancellationToken ct)
    {
        var successMessages = new List<string>();
        var errors = new List<string>();
        var itemResults = new Dictionary<string, bool>();
        var itemErrors = new Dictionary<string, string>();

        try
        {
            foreach (var cmd in request.Commands)
            {
                var key = cmd.Id.ToString();
                try
                {
                    var changed = await _service.UpdateAsync(cmd, ct);
                    itemResults[key] = true;
                    if (changed)
                        successMessages.Add($"✏️ مجوز {key} بروزرسانی شد.");
                }
                catch (Exception ex)
                {
                    itemResults[key] = false;
                    itemErrors[key] = ex.Message;
                    errors.Add($"❌ بروزرسانی مجوز {key} ناموفق: {ex.Message}");
                }
            }

            var status = errors.Count == 0
                ? BatchStatus.AllSucceeded
                : itemResults.Values.All(v => !v)
                    ? BatchStatus.AllFailed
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
            _logger.LogError(ex, "Critical failure during batch update");
            return BatchResult<bool>.Fail(ex.Message);
        }
    }
}

// ═══════════════════════════════════════════════════════════
//  BatchDelete
// ═══════════════════════════════════════════════════════════

public record BatchDeleteIndicatorValuePermissionsCommand(
    List<DeleteIndicatorValuePermissionCommand> Commands)
    : IRequest<BatchResult<bool>>;

public class BatchDeleteIndicatorValuePermissionsCommandHandler
    : IRequestHandler<BatchDeleteIndicatorValuePermissionsCommand, BatchResult<bool>>
{
    private readonly IIndicatorValuePermissionService _service;
    private readonly ILogger<BatchDeleteIndicatorValuePermissionsCommandHandler> _logger;

    public BatchDeleteIndicatorValuePermissionsCommandHandler(
        IIndicatorValuePermissionService service,
        ILogger<BatchDeleteIndicatorValuePermissionsCommandHandler> logger)
    {
        _service = service;
        _logger = logger;
    }

    public async Task<BatchResult<bool>> Handle(
        BatchDeleteIndicatorValuePermissionsCommand request, CancellationToken ct)
    {
        var successMessages = new List<string>();
        var errors = new List<string>();
        var itemResults = new Dictionary<string, bool>();
        var itemErrors = new Dictionary<string, string>();

        try
        {
            foreach (var cmd in request.Commands)
            {
                var key = cmd.Id.ToString();
                try
                {
                    await _service.DeleteAsync(cmd.Id, ct);
                    itemResults[key] = true;
                    successMessages.Add($"🗑️ مجوز {key} حذف شد.");
                }
                catch (Exception ex)
                {
                    itemResults[key] = false;
                    itemErrors[key] = ex.Message;
                    errors.Add($"❌ حذف مجوز {key} ناموفق: {ex.Message}");
                }
            }

            var status = errors.Count == 0
                ? BatchStatus.AllSucceeded
                : itemResults.Values.All(v => !v)
                    ? BatchStatus.AllFailed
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
            _logger.LogError(ex, "Critical failure during batch delete");
            return BatchResult<bool>.Fail(ex.Message);
        }
    }
}