using Core.Domain.Common.EntityProperties;
using EPM.Domain.Enums;
using System;
using System.Collections.Generic;

namespace EPM.Domain.Entities;

public class Indicator : BaseEntity, IAuditableEntity , IHasEffectivePeriod , ISoftRemovable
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
    #region Impelement IHasEffectivePeriod
    public DateTime? EffectiveFrom { get; private set; }
    public DateTime? EffectiveTo { get; private set; }
    public bool IsCurrent { get; private set; }

    public async Task SetEffectiveFrom(DateTime? value)
    {
        EffectiveFrom = value;
        Touch();
        await Task.CompletedTask;
    }
    public async Task SetEffectiveTo(DateTime? value)
    {
        EffectiveTo = value;
        Touch();
        await Task.CompletedTask;
    }
    public async Task SetIsCurrent(bool value)
    {
        IsCurrent = value;
        Touch();
        await Task.CompletedTask;
    }
    #endregion
    public string Code { get; set; } = null!;

    public string Title { get; set; } = null!;


    public IndicatorType Type { get; set; }

    public IndicatorManuality Manuality { get; set; }

    public IndicatorPeriod Period { get; set; }

    public IndicatorMeasure Measure{ get; set; }

    public IndicatorDesirability Desirability{ get; set; }

    public IndicatorForm Form { get; set; }

    public string? Formula { get; set; }

    public string? Description { get; set; }



    public virtual ICollection<ClaimUserOnIndicator> ClaimUserOnIndicators { get; set; } = new List<ClaimUserOnIndicator>();

 
    public virtual ICollection<IndicatorCategory> IndicatorCategories { get; set; } = new List<IndicatorCategory>();

    public virtual ICollection<IndicatorValue> IndicatorValues { get; set; } = new List<IndicatorValue>();

    public virtual ICollection<MapItem> MapItems { get; set; } = new List<MapItem>();
}
