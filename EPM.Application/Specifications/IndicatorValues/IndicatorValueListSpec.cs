using EPM.Domain.Entities;
using Template.Application.Common.Specifications;

namespace EPM.Application.Specifications.IndicatorValues;

public sealed class IndicatorValueListSpec : BaseSearchSpec<IndicatorValue>
{
    public IndicatorValueListSpec(Guid indicatorId, int? take, int? skip)
        : base(x => x.FkIndicatorId == indicatorId)
    {
        if (take > 0 && take != null)
            ApplyPaging(skip ?? 0, take.Value);
        ApplyOrderByDescending(x => x.DateTime);
    }
}