using Core.Shared.Results;
using EPM.Application.Commands.Indicators;
using EPM.Application.DTOs.Indicators;
using EPM.Domain.Entities;
using EPM.Domain.Enums;
using Template.Application.Abstractions;

namespace EPM.Application.Abstractions.Indicators;

public interface IIndicatorService
    : IFlatQueryService<Indicator, IndicatorDto, Guid>,
      IFlatCommandService<Indicator, Guid, CreateIndicatorCommand, UpdateIndicatorCommand>
{

}