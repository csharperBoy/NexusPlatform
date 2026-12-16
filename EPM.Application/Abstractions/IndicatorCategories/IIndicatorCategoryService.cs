using EPM.Application.DTOs.Categories;
using EPM.Application.DTOs.Indicators;
using EPM.Domain.Entities;
using Template.Application.Abstractions;

namespace EPM.Application.Abstractions.IndicatorCategories;

public interface IIndicatorCategoryService
    : IAssociationSyncService<Indicator, Category, Guid, Guid>,
      IAssociationQueryService<Indicator, Category, Guid, Guid>,
      IAssociationFullQueryService<Indicator, Category, Guid, Guid, IndicatorDto, CategoryDto>
{
}