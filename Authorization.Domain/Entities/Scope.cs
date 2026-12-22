using Core.Domain.Attributes;
using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
namespace Authorization.Domain.Entities
{
    [SecuredResource("Authorization.Scope")]
    public class Scope : BaseEntity, IAuditableEntity
    {
        #region IAuditableEntity Implement
        public void Touch() => ModifiedAt = DateTime.UtcNow;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public string? CreatedBy { get; set; }
        public DateTime? ModifiedAt { get; set; }
        public string? ModifiedBy { get; set; }
        #endregion

        public Guid PermissionId { get; set; }
        public ScopeType scope { get; set; }

        // ─── Join support (scope on related entity) ───
        /// <summary>
        /// اگر set باشد، scope روی entity مربوطه اعمال می‌شود (نه خود entity).
        /// مثلاً برای IndicatorValue: JoinEntity="Indicator" → scope روی Indicator.Owner...
        /// </summary>
        public string? JoinEntity { get; set; }

        /// <summary>
        /// FK روی entity خودمان (مثلاً "FkIndicatorId" روی IndicatorValue)
        /// </summary>
        public string? JoinLocalKey { get; set; }

        /// <summary>
        /// PK روی entity مربوطه (مثلاً "Id" روی Indicator)
        /// </summary>
        public string? JoinForeignKey { get; set; }

        public virtual Permission Permission { get; set; } = null!;

        protected Scope() { }

        public Scope(Guid permissionId, ScopeType scope, string? joinEntity = null,
            string? joinLocalKey = null, string? joinForeignKey = null)
        {
            PermissionId = permissionId;
            this.scope = scope;
            JoinEntity = joinEntity;
            JoinLocalKey = joinLocalKey;
            JoinForeignKey = joinForeignKey;
        }

        public void SetJoin(string? joinEntity, string? joinLocalKey, string? joinForeignKey)
        {
            JoinEntity = joinEntity;
            JoinLocalKey = joinLocalKey;
            JoinForeignKey = joinForeignKey;
            Touch();
        }
    }
}