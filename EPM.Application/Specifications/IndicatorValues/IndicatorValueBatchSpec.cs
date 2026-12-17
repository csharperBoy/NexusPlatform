using EPM.Domain.Entities;
using Template.Application.Common.Specifications;

namespace EPM.Application.Specifications.IndicatorValues;

public sealed class IndicatorValueBatchSpec : BaseSearchSpec<IndicatorValue>
{
    public IndicatorValueBatchSpec(IReadOnlyList<Guid> indicatorIds)
        : base(x => indicatorIds.Contains(x.FkIndicatorId))
    {
        ApplyOrderByDescending(x => x.DateTime);
    }
}