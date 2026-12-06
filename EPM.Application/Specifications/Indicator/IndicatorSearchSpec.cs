using Core.Domain.Specifications;

namespace EPM.Application.Specifications.Indicator;

public sealed class IndicatorSearchSpec : BaseSpecification<EPM.Domain.Entities.Indicator>
{
    public IndicatorSearchSpec(string? search, int? take, int? skip)
        : base(r => r.IsRemove != true &&
            (search == null ||
             (r.Code != null && r.Code.Contains(search.Trim())) ||
             (r.Title != null && r.Title.Contains(search.Trim())) ||
             (r.Description != null && r.Description.Contains(search.Trim()))))
    {
        if (take > 0 && take != null)
            ApplyPaging(take.Value, skip ?? 0);
        ApplyOrderBy(indicator => indicator.Title);
    }
}