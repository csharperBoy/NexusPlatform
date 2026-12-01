using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using EPM.Domain.Enums;
using System;
using System.Collections.Generic;

namespace EPM.Domain.Entities;

public class Indicator : BaseEntity, IAuditableEntity, IHasEffectivePeriod, ISoftRemovable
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

    public IndicatorMeasure Measure { get; set; }

    public IndicatorDesirability Desirability { get; set; }

    public string LkpForm { get; set; }

    public string? Formula { get; set; }

    public string? Description { get; set; }



    public virtual ICollection<ClaimUserOnIndicator> ClaimUserOnIndicators { get; set; } = new List<ClaimUserOnIndicator>();


    public virtual ICollection<IndicatorCategory> IndicatorCategories { get; set; } = new List<IndicatorCategory>();

    public virtual ICollection<IndicatorValue> IndicatorValues { get; set; } = new List<IndicatorValue>();

    public virtual ICollection<MapItem> MapItems { get; set; } = new List<MapItem>();

    public Indicator()
    {

    }

    public Indicator(
        string? _Code,
        string? _Title,
        IndicatorType? _Type,
        IndicatorManuality _manuality,
        IndicatorPeriod _period,
        IndicatorMeasure _measure,
        IndicatorDesirability _desirability,
        string _lkpForm,
        string _formula,
          DateTime? _EffectiveFrom,
     DateTime? _EffectiveTo,
     bool _IsCurrent,
    string _description
        )
    {
        Code = _Code;
        Title = _Title;
        Type = _Type ?? IndicatorType.Indicator;
        Manuality = _manuality;
        Period = _period;
        Measure = _measure;
        Desirability = _desirability;
        LkpForm = _lkpForm;
        Formula = _formula;
        Description = _description;
        EffectiveFrom = _EffectiveFrom;
        EffectiveTo = _EffectiveTo;
        IsCurrent = _IsCurrent;
        CreatedAt = DateTime.UtcNow;
    }

    public bool ApplyChange(
        Optional<string> code,
        Optional<string> title,
        Optional<IndicatorType> type,
        Optional<IndicatorManuality> manuality,
        Optional<IndicatorPeriod> period,
        Optional<IndicatorMeasure> measure,
        Optional<IndicatorDesirability> desirability,
        Optional<string> lkpForm,
        Optional<string> formula,
        Optional<DateTime?> effectiveFrom,
        Optional<DateTime?> effectiveTo,
        Optional<bool> isCurrent,
        Optional<string> description
    )
    {

        var hasChanges = false;


        if (code.IsSet && !string.Equals(code.Value?.Trim(), this.Code?.Trim(), StringComparison.Ordinal))
        {
            this.Code = code.Value;
            hasChanges = true;
        }
        if (title.IsSet && !string.Equals(title.Value?.Trim(), this.Title?.Trim(), StringComparison.Ordinal))
        {
            this.Title = title.Value;
            hasChanges = true;
        }
        if (type.IsSet && type.Value != this.Type)
        {
            this.Type = type.Value;
            hasChanges = true;
        }
        if (manuality.IsSet && manuality.Value != this.Manuality)
        {
            this.Manuality = manuality.Value;
            hasChanges = true;
        }
        if (period.IsSet && period.Value != this.Period)
        {
            this.Period = period.Value;
            hasChanges = true;
        }
        if (measure.IsSet && measure.Value != this.Measure)
        {
            this.Measure = measure.Value;
            hasChanges = true;
        }
        if (desirability.IsSet && desirability.Value != this.Desirability)
        {
            this.Desirability = desirability.Value;
            hasChanges = true;
        }
        if (lkpForm.IsSet && !string.Equals(lkpForm.Value?.Trim(), this.LkpForm?.Trim(), StringComparison.Ordinal))
        {
            this.LkpForm = lkpForm.Value;
            hasChanges = true;
        }
        if (formula.IsSet && !string.Equals(formula.Value?.Trim(), this.Formula?.Trim(), StringComparison.Ordinal))
        {
            this.Formula = formula.Value;
            hasChanges = true;
        }
        if (effectiveFrom.IsSet && EffectiveFrom == effectiveFrom.Value)
        {
            this.EffectiveFrom = effectiveFrom.Value;
            hasChanges = true;
        }
        if (effectiveTo.IsSet && EffectiveTo == effectiveTo.Value)
        {
            this.EffectiveTo = effectiveTo.Value;
            hasChanges = true;
        }
        if (isCurrent.IsSet && IsCurrent == isCurrent.Value)
        {
            this.IsCurrent = isCurrent.Value;
            hasChanges = true;
        }
        if (description.IsSet && !string.Equals(description.Value?.Trim(), this.Description?.Trim(), StringComparison.Ordinal))
        {
            this.Description = description.Value;
            hasChanges = true;
        }

        return hasChanges;
    }
}
