using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using EPM.Domain.Enums;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using Template.Domain.Abstractions;

namespace EPM.Domain.Entities;

public class Indicator : BaseEntity, IAuditableEntity, IHasEffectivePeriod, ISoftRemovable,IOwnerableEntity,
    IHasCode, IHasTitle, IHasDescription
{
    #region impelement IOwnerableEntity

    public Guid? OwnerOrganizationUnitId { get; protected set; }
    public Guid? OwnerPositionId { get; protected set; }
    public Guid? OwnerPersonId { get; protected set; }
    public Guid? OwnerUserId { get; protected set; }

    public void SetOwners(Guid? userId, Guid? personId, Guid? positiontId, Guid? orgUnitId)
    {
        OwnerUserId = userId;
        OwnerPersonId = personId;
        OwnerPositionId = positiontId;
        OwnerOrganizationUnitId = orgUnitId;
    }
    public void SetPersonOwner(Guid personId)
    {
        OwnerPersonId = personId;
    }
    public void SetUserOwner(Guid userId)
    {
        OwnerUserId = userId;
    }
    public void SetPositionOwner(Guid positiontId)
    {
        OwnerPositionId = positiontId;
    }
    public void SetOrganizationUnitOwner(Guid orgUnitId)
    {
        OwnerOrganizationUnitId = orgUnitId;
    }

    #endregion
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

    #region IHasEffectivePeriod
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

    [Display(Name = "کد")]
    public string Code { get; set; } = null!;

    [Display(Name = "عنوان")]
    public string Title { get; set; } = null!;

    [Display(Name = "نوع")]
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

    public Indicator() { }

    public Indicator(
        string? _Code,
        string? _Title,
        IndicatorType? _Type,
        IndicatorManuality _manuality,
        IndicatorPeriod _period,
        IndicatorMeasure _measure,
        IndicatorDesirability _desirability,
        string _lkpForm,
        string? _formula,
        string? _description,
        DateTime? _EffectiveFrom,
        DateTime? _EffectiveTo,
        bool _IsCurrent)
    {
        Code = _Code!;
        Title = _Title!;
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
        Optional<string?> lkpForm,
        Optional<string?> formula,          // ← string?
        Optional<string?> description,      // ← string?
        Optional<DateTime?> effectiveFrom,
        Optional<DateTime?> effectiveTo,
        Optional<bool> isCurrent)
    {
        var hasChanges = false;

        if (code.IsSet && !string.Equals(code.Value?.Trim(), this.Code?.Trim(), StringComparison.Ordinal))
        {
            this.Code = code.Value!;
            hasChanges = true;
        }
        if (title.IsSet && !string.Equals(title.Value?.Trim(), this.Title?.Trim(), StringComparison.Ordinal))
        {
            this.Title = title.Value!;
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
        if (lkpForm.IsSet && !string.Equals(lkpForm.Value.Trim(), this.LkpForm.Trim(), StringComparison.Ordinal))
        {
            this.LkpForm = lkpForm.Value ?? "";
            hasChanges = true;
        }
        if (formula.IsSet && !string.Equals(formula.Value?.Trim(), this.Formula?.Trim(), StringComparison.Ordinal))
        {
            this.Formula = formula.Value;
            hasChanges = true;
        }
        if (description.IsSet && !string.Equals(description.Value?.Trim(), this.Description?.Trim(), StringComparison.Ordinal))
        {
            this.Description = description.Value;
            hasChanges = true;
        }
        // ─── باگ اصلی: == بود، باید != باشد ───
        if (effectiveFrom.IsSet && this.EffectiveFrom != effectiveFrom.Value)
        {
            this.EffectiveFrom = effectiveFrom.Value;
            hasChanges = true;
        }
        if (effectiveTo.IsSet && this.EffectiveTo != effectiveTo.Value)
        {
            this.EffectiveTo = effectiveTo.Value;
            hasChanges = true;
        }
        if (isCurrent.IsSet && this.IsCurrent != isCurrent.Value)
        {
            this.IsCurrent = isCurrent.Value;
            hasChanges = true;
        }

        return hasChanges;
    }
}