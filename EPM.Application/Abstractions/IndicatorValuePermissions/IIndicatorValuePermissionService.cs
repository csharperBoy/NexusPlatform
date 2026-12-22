using Core.Shared.DTOs.Authorization;
using Core.Shared.Enums.Authorization;
using Core.Shared.Results;
using EPM.Application.DTOs.IndicatorValuePermissions;

namespace EPM.Application.Abstractions.IndicatorValuePermissions;

public interface IIndicatorValuePermissionService
{
    Task<PagedResult<IndicatorValuePermissionDto>> GetListAsync(
     string? searchText,
     IReadOnlyList<Guid>? indicatorIds,
     IReadOnlyList<Guid>? personIds,
     IReadOnlyList<Guid>? postIds,
     int? take,
     int? skip,
     CancellationToken ct = default);

    Task<IndicatorValuePermissionDto?> GetByIdAsync(Guid id, CancellationToken ct = default);

    Task<Guid> CreateAsync(
        CreateIndicatorValuePermissionCommand cmd, CancellationToken ct = default);

    Task<bool> UpdateAsync(
        UpdateIndicatorValuePermissionCommand cmd, CancellationToken ct = default);

    Task<bool> DeleteAsync(Guid id, CancellationToken ct = default);
    /// <summary>
    /// بررسی این‌که آیا کاربر روی مقادیر یک شاخص خاص دسترسی دارد یا نه.
    /// - action: null → همه‌ی actionها (Read, Create, Update, Delete, Export)
    /// </summary>
    Task<AccessInquiryResult> CheckAccessAsync(
        Guid userId,
        Guid indicatorId,
        PermissionAction? action,
        CancellationToken ct = default);
}

// ─── Commands ───

public record CreateIndicatorValuePermissionCommand(
    Core.Shared.Enums.Authorization.AssigneeType AssigneeType,
    Guid AssigneeId,
    Core.Shared.Enums.Authorization.PermissionAction Action,
    Core.Shared.Enums.Authorization.PermissionEffect Effect,
    string Mode,   // "Direct" | "Conditional"
    Guid? IndicatorId = null,
    string? ConditionField = null,
    string? ConditionJoin = null,
    string? ConditionOperator = null,
    string? ConditionValue = null,
    DateTime? EffectiveFrom = null,
    DateTime? ExpiresAt = null,
    bool IsActive = true,
    string? Description = null,
    string? ClientTempId = null
) : MediatR.IRequest<Result<Guid>>;

public record UpdateIndicatorValuePermissionCommand(
    Guid Id,   // Permission.Id
    Core.Shared.Enums.Authorization.PermissionEffect Effect,
    string Mode,
    Guid? IndicatorId = null,
    string? ConditionField = null,
    string? ConditionJoin = null,
    string? ConditionOperator = null,
    string? ConditionValue = null,
    DateTime? EffectiveFrom = null,
    DateTime? ExpiresAt = null,
    bool IsActive = true,
    string? Description = null
) : MediatR.IRequest<Result<bool>>;

public record DeleteIndicatorValuePermissionCommand(Guid Id)
    : MediatR.IRequest<Result<bool>>;