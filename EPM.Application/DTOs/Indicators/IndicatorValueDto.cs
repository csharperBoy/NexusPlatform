using Core.Shared.Results;
using EPM.Domain.Enums;

namespace EPM.Application.DTOs.Indicators;

public class IndicatorValueDto : DtoPermissions
{
    public Guid Id { get; set; }
    public Guid FkIndicatorId { get; set; }
    public IndicatorValueType Type { get; set; }
    public string LkpShift { get; set; } = null!;
    public DateTime DateTime { get; set; }
    public decimal Value { get; set; }
    public decimal ValueCumulative { get; set; }
    public string? Description { get; set; }
}