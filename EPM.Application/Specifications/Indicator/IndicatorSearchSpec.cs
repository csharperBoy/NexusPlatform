using Core.Domain.Specifications;
using EPM.Domain.Enums;

namespace EPM.Application.Specifications.Indicator;

public sealed class IndicatorSearchSpec : BaseSpecification<EPM.Domain.Entities.Indicator>
{
    public IndicatorSearchSpec(string? search, IndicatorType? type = null, DateTime? effectiveFrom = null, int? take = null, int? skip = null)
        : base(r => r.IsRemove != true &&
                (type == null || r.Type == type) &&
                (effectiveFrom == null || r.EffectiveFrom == effectiveFrom) &&

            (search == null ||
             (r.Code != null && r.Code.Contains(search.Trim())) ||
             (r.Title != null && r.Title.Contains(search.Trim())) ||
             (r.Description != null && r.Description.Contains(search.Trim())))


        )
    {
        if (take > 0 && take != null)
            ApplyPaging( skip ?? 0, take.Value);
        ApplyOrderBy(indicator => indicator.Title);
    }
}