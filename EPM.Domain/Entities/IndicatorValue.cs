using Core.Domain.Common.EntityProperties;
using EPM.Domain.Enums;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using Template.Domain.Abstractions;

namespace EPM.Domain.Entities;

public partial class IndicatorValue
    : BaseEntity,
      IAuditableEntity,
      ISoftRemovable,
      IDetailEntity<Guid>
{
    #region IAuditableEntity
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string? CreatedBy { get; set; }
    public DateTime? ModifiedAt { get; set; }
    public string? ModifiedBy { get; set; }
    public void Touch() => ModifiedAt = DateTime.UtcNow;
    #endregion

    #region ISoftRemovable
    public bool IsRemove { get; private set; } = false;
    public async Task SetIsRemove(bool value)
    {
        IsRemove = value;
        Touch();
        await Task.CompletedTask;
    }
    #endregion

    #region IDetailEntity<Guid>
    public Guid FkIndicatorId { get; set; }
    public Guid GetMasterId() => FkIndicatorId;
    public void SetMasterId(Guid id) => FkIndicatorId = id;
    #endregion

    public IndicatorValueType Type { get; set; }

    [Display(Name = "شیفت")]
    public string LkpShift { get; set; } = null!;

    [Display(Name = "تاریخ")]
    public DateTime DateTime { get; set; }
    public decimal Value { get; set; }
    public decimal ValueCumulative { get; set; }
    public string? Description { get; set; }

    public virtual Indicator FkIndicator { get; set; } = null!;
}