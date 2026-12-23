using Core.Shared.DTOs.Authorization;
using Core.Shared.Enums.Authorization;
using Core.Shared.Results;
using EPM.Application.DTOs.IndicatorValuePermissions;
using MediatR;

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
    Task<Guid> CreateAsync(CreateIndicatorValuePermissionCommand cmd, CancellationToken ct = default);
    Task<bool> UpdateAsync(UpdateIndicatorValuePermissionCommand cmd, CancellationToken ct = default);
    Task<bool> DeleteAsync(Guid id, CancellationToken ct = default);

    Task<AccessInquiryResult> CheckAccessAsync(
        Guid userId,
        Guid indicatorId,
        PermissionAction? action,
        CancellationToken ct = default);
}

public record CreateIndicatorValuePermissionCommand(
    AssigneeType AssigneeType,
    Guid EntityId,
    PermissionAction Action,
    PermissionEffect Effect,
    string Mode,
    List<Guid>? IndicatorIds = null,
    List<int>? ValueTypes = null,
    string? ConditionField = null,
    string? ConditionJoin = null,
    string? ConditionOperator = null,
    string? ConditionValue = null,
    DateTime? EffectiveFrom = null,
    DateTime? ExpiresAt = null,
    bool IsActive = true,
    string? Description = null,
    string? ClientTempId = null
) : IRequest<Result<Guid>>;

public record UpdateIndicatorValuePermissionCommand(
    Guid Id,
    PermissionEffect Effect,
    string Mode,
    List<Guid>? IndicatorIds = null,
    List<int>? ValueTypes = null,
    string? ConditionField = null,
    string? ConditionJoin = null,
    string? ConditionOperator = null,
    string? ConditionValue = null,
    DateTime? EffectiveFrom = null,
    DateTime? ExpiresAt = null,
    bool IsActive = true,
    string? Description = null
) : IRequest<Result<bool>>;

public record DeleteIndicatorValuePermissionCommand(Guid Id) : IRequest<Result<bool>>;