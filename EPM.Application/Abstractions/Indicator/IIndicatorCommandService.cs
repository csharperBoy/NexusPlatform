using Core.Domain.Common;
using EPM.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace EPM.Application.Abstractions.Indicator
{
    public interface IIndicatorCommandService
    {

        Task SaveAsync();
        Task<Guid> CreateAsync(
            string _Code,
            string _Title,
            IndicatorType _Type,
            IndicatorManuality _Manuality,
            IndicatorPeriod _Period,
            IndicatorMeasure _Measure,
            IndicatorDesirability _Desirability,
            string _LkpForm,
            string? _Formula,
            string? _Description,
            DateTime? _EffectiveFrom,
            DateTime? _EffectiveTo,
            bool _IsCurrent
            );
        Task DeleteAsync(Guid id);
        Task<bool> UpdateAsync(
            Guid id,
            Optional<string> _Code,
            Optional<string> _Title,
            Optional<IndicatorType> _Type,
            Optional<IndicatorManuality> _Manuality,
            Optional<IndicatorPeriod> _Period,
            Optional<IndicatorMeasure> _Measure,
            Optional<IndicatorDesirability> _Desirability,
            Optional<string?> _LkpForm,
            Optional<string?> _Formula,
            Optional<string?> _Description,
            Optional<DateTime?> _EffectiveFrom,
            Optional<DateTime?> _EffectiveTo,
            Optional<bool> _IsCurrent
            );
    }
}
