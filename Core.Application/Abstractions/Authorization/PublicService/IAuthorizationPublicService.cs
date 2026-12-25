using Core.Shared.Enums.Authorization;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Core.Application.Abstractions.Authorization.PublicService
{

    public interface IAuthorizationPublicService
    {
        Task<IReadOnlyList<Guid>> GetUserPermissionAssigneeIdsByPartyIdAsync(
    Guid partyId, CancellationToken ct = default);
        // ─── Assignee ───
        Task<Guid> GetAssigneeAsync(
            AssigneeType type, Guid entityId, CancellationToken ct = default);
        Task<Guid> ResolveAssigneeIdAsync(
           AssigneeType type, Guid assigneeId, CancellationToken ct = default);

        // ─── Resource ───
        Task<Guid?> GetResourceIdByKeyAsync(string key, CancellationToken ct = default);

        // ─── Permission ───
        Task<Guid> CreatePermissionAsync(
            PublicCreatePermissionRequest request, CancellationToken ct = default);

        Task<bool> UpdatePermissionAsync(
            PublicUpdatePermissionRequest request, CancellationToken ct = default);

        Task<bool> DeletePermissionAsync(Guid permissionId, CancellationToken ct = default);

        Task<PublicPermissionDto?> GetPermissionByIdAsync(
            Guid permissionId, CancellationToken ct = default);

        Task<PublicPagedResult<PublicPermissionDto>> GetPermissionsAsync(
            PublicGetPermissionsQuery query, CancellationToken ct = default);
    }

    // ─── Request/DTO types ───

    public record PublicCreatePermissionRequest(
        Guid ResourceId,
        Guid AssigneeId,
        PermissionAction Action,
        PermissionEffect Effect,
        IReadOnlyList<PublicRuleInput>? Rules = null,
        DateTime? EffectiveFrom = null,
        DateTime? ExpiresAt = null,
        bool IsActive = true,
        string? Description = null,
        string CreatedBy = "system");

    public record PublicUpdatePermissionRequest(
        Guid PermissionId,
        PermissionEffect Effect,
        IReadOnlyList<PublicRuleInput>? Rules = null,   // null → keep existing
        DateTime? EffectiveFrom = null,
        DateTime? ExpiresAt = null,
        bool? IsActive = null,
        string? Description = null,
        string? ModifiedBy = null);

    public record PublicRuleInput(
        string FieldName,
        ComparisonOperator Operator,
        string? Value,
        LogicalOperator? LogicalOperator = null,
        int? GroupOrder = null,
        string? JoinLocalKey = null,
        string? JoinForeignKey = null,
        string? JoinEntity = null);

    public record PublicGetPermissionsQuery(
        string? ResourceKey = null,
        Guid? ResourceId = null,
        PermissionAction? Action = null,
        IReadOnlyList<Guid>? AssigneeIds = null,
        string? RuleFieldName = null,
        IReadOnlyList<string>? RuleFieldValues = null,
        int? Take = null,
        int? Skip = null,
        string? SearchText = null);

    public record PublicPagedResult<T>(IReadOnlyList<T> Items, int TotalCount);

    public class PublicPermissionDto
    {
        public Guid Id { get; set; }
        public string? Code { get; set; }   // ← NEW

        public Guid ResourceId { get; set; }
        public string ResourceKey { get; set; } = string.Empty;
        public Guid AssigneeId { get; set; }
        public AssigneeType AssigneeType { get; set; }
        public PermissionAction Action { get; set; }
        public PermissionEffect Effect { get; set; }
        public DateTime? EffectiveFrom { get; set; }
        public DateTime? ExpiresAt { get; set; }
        public bool IsActive { get; set; }
        public string? Description { get; set; }
        public List<PublicRuleDto> Rules { get; set; } = new();
    }

    public class PublicRuleDto
    {
        public string? FieldName { get; set; }
        public ComparisonOperator Operator { get; set; }
        public string? Value { get; set; }
        public LogicalOperator? LogicalOperator { get; set; }
        public int? GroupOrder { get; set; }
        public string? JoinLocalKey { get; set; }
        public string? JoinForeignKey { get; set; }
        public string? JoinEntity { get; set; }

    }
}
