using Authorization.Application.DTOs;
using Core.Shared.DTOs.Authorization;

namespace Authorization.Application.Provider;

/// <summary>
/// Snapshot serializable برای cache — جایگزین UserDataContext در cache.
/// UserDataContext private setters دارد → نمی‌شود مستقیم serialize کرد.
/// </summary>
public record CachedUserContext(
    Guid UserId,
    Guid UserPermissionAssigneeId,
    string? UserName,
    Guid? PartyId,
    Guid? PartyPermissionAssigneeId,
    Guid?[] OrganizationUnitIds,
    Guid?[] OrganizationUnitIdsWithDescendants,
    Guid[] PostIds,
    Guid[] PostPermissionAssigneeIds,
    Guid[] RoleIds,
    Guid[] RolePermissionAssigneeIds,
    PermissionDto[] Permissions);