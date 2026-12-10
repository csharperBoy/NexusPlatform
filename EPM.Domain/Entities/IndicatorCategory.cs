using Core.Domain.Common.EntityProperties;
using System;
using System.Collections.Generic;
using Template.Domain.Abstractions;

namespace EPM.Domain.Entities;

public partial class IndicatorCategory
    : BaseEntity,
      IAuditableEntity,
      ISoftRemovable,
      IAssociationEntity<Indicator, Category, Guid>
{
    #region IAuditableEntity Impelement
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string? CreatedBy { get; set; }
    public DateTime? ModifiedAt { get; set; }
    public string? ModifiedBy { get; set; }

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

    #region IAssociationEntity<Indicator, Category, Guid> Impelement
    public Guid FkIndicatorId { get; set; }
    public Guid FkCategoryId { get; set; }

    public Guid GetLeftId() => FkIndicatorId;
    public Guid GetRightId() => FkCategoryId;
    public void SetLeftId(Guid id) => FkIndicatorId = id;
    public void SetRightId(Guid id) => FkCategoryId = id;
    #endregion

    public string? Description { get; set; }

    public virtual Category FkCategory { get; set; } = null!;
    public virtual Indicator FkIndicator { get; set; } = null!;

    public virtual ICollection<MapItem> MapItems { get; set; } = new List<MapItem>();
}