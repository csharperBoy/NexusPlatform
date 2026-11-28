using Core.Domain.Specifications;
using EPM.Domain.Entities;

namespace Trader.Application.Specifications.CurrencyRates;

public sealed class CategorySearchSpec : BaseSpecification<Category>
{
    public CategorySearchSpec(
        string? search, int? take, int? skip)
        : base(r => r.IsRemove != true &&
                      (search == null || r.Code.Contains(search.Trim()) || r.Title.Contains(search.Trim()) || r.Description.Contains(search.Trim()))
                 )

    {
        if (take > 0 && take != null)
        {
            ApplyPaging(take.Value, skip ?? 0);
        }
        ApplyOrderBy(category => category.OrderNum);
        ApplyThenOrderBy(category => category.Title);
    }
}