using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using EPM.Domain.Enums;
using System;
using System.Collections.Generic;
using Template.Domain.Abstractions;

namespace EPM.Domain.Entities;

public  class Category : BaseEntity , IAuditableEntity , ISoftRemovable , IHierarchicalStructureEntity<Category,Guid?>,


    IHasCode,
    IHasTitle,
    IHasDescription,
    IHasOrderNum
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

    #region IHierarchicalStructureEntity Impelement
    public Guid? ParentId { get; private set; }
    public virtual Category? Parent { get; private set; }
    public virtual ICollection<Category> Children { get; private set; } = new List<Category>();
    public void ChangeParent(Guid? newParentId)
    {
        if (newParentId == Id)
            throw new InvalidOperationException("Menu cannot be its own parent.");

        ParentId = newParentId;
        Touch();

        // ارسال ایونت وقتی ساختار سلسله مراتب تغییر می‌کند
        //AddDomainEvent(new MenuHierarchyChangedEvent(Id));
    }
    #endregion

    public CategoryType Type { get;private set; }


    public string? Code { get; private set; }

    public string? Title { get; private set; }

    public int? OrderNum { get; private set; }

    public string? Description { get; private set; }




    public virtual ICollection<IndicatorCategory> IndicatorCategories { get; set; } = new List<IndicatorCategory>();


    public virtual ICollection<MapItem> MapItems { get; set; } = new List<MapItem>();
    public Category()
    {

    }
    public Category(string? _Code, CategoryType? _Type, Guid? _ParentId, string? _Title, int? _OrderNum, string? _Description)
    {
        Code = _Code;
        Type = _Type ?? CategoryType.Unknown;
        ParentId = _ParentId;
        Title = _Title;
        OrderNum = _OrderNum;
        Description = _Description;
        CreatedAt = DateTime.UtcNow;
    }

    public bool ApplyChange(Optional<string> code, Optional<string> title, Optional<CategoryType> type, Optional<Guid?> parentId, Optional<int?> orderNum, Optional<string?> description)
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
        if (parentId.IsSet && parentId.Value != this.ParentId)
        {
            this.ParentId = parentId.Value;
            hasChanges = true;
        }
        if (orderNum.IsSet && orderNum.Value != this.OrderNum)
        {
            this.OrderNum = orderNum.Value;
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
