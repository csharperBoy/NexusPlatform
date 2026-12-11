using Core.Shared.Results;
using EPM.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace EPM.Application.DTOs.Indicators
{
    public class IndicatorDto : DtoPermissions
    {
        public Guid Id { get; set; }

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

        public DateTime? EffectiveFrom { get; set; }
        public DateTime? EffectiveTo { get; set; }
        public bool IsCurrent { get; set; }

    }
}
