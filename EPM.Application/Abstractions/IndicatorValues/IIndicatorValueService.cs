using EPM.Application.Commands.IndicatorValues;
using EPM.Application.DTOs.Indicators;
using EPM.Domain.Entities;
using Template.Application.Abstractions;

namespace EPM.Application.Abstractions.IndicatorValues;

public interface IIndicatorValueService
    : IMasterDetailCommandService<IndicatorValue, Guid, Guid,
          CreateIndicatorValueCommand, UpdateIndicatorValueCommand, DeleteIndicatorValueCommand>,
      IMasterDetailQueryService<IndicatorValue, IndicatorValueDto, Guid>
{
}