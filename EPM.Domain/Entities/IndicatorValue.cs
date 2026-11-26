using Core.Domain.Common.EntityProperties;
using EPM.Domain.Enums;
using System;
using System.Collections.Generic;

namespace EPM.Domain.Entities;

public partial class IndicatorValue : BaseEntity, IAuditableEntity,ISoftRemovable
{
    #region IAuditableEntity Impelement
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow; // 📌 زمان ایجاد
    public string? CreatedBy { get; set; }                      // 📌 کاربر ایجادکننده
    public DateTime? ModifiedAt { get; set; }                   // 📌 زمان آخرین تغییر
    public string? ModifiedBy { get; set; }                     // 📌 کاربر آخرین تغییر

    public void Touch() => ModifiedAt = DateTime.UtcNow;
    #endregion

    #region ISoftRemovable Impelement
    public bool IsRemove { get; private set; } = false;

    public async Task SetIsRemove(bool value)
    {
        IsRemove = value;
        Touch();
        await Task.CompletedTask;
    }
    #endregion
    public Guid FkIndicatorId { get; set; }

    public IndicatorValueType Type  { get; set; }

    public string ShiftTitle { get; set; }

    public DateTime DateTime { get; set; }

    public decimal Value { get; set; }

    public decimal ValueCumulative { get; set; }

    public string? Description { get; set; }

    public virtual Indicator FkIndicator { get; set; } = null!;

}
