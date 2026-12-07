using Core.Domain.Specifications;
using EPM.Domain.Entities;

namespace EPM.Application.Specifications.Category;   // ← قبلاً Trader بود

public sealed class CategorySearchSpec : BaseSpecification<EPM.Domain.Entities.Category>
{
    public CategorySearchSpec(string? search, int? take, int? skip)
        : base(r => r.IsRemove != true &&
            (search == null ||
             (r.Code != null && r.Code.Contains(search.Trim())) ||
             (r.Title != null && r.Title.Contains(search.Trim())) ||
             (r.Description != null && r.Description.Contains(search.Trim()))))
    {
        if (take > 0 && take != null)
            ApplyPaging( skip ?? 0 , take.Value);
        ApplyOrderBy(category => category.OrderNum);
        ApplyThenOrderBy(category => category.Title);
    }
}