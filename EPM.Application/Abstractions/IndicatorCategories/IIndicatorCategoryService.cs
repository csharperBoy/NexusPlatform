using EPM.Domain.Entities;
using Template.Application.Abstractions;

namespace EPM.Application.Abstractions.IndicatorCategories;

public interface IIndicatorCategoryService
    : IAssociationSyncService<Indicator, Category, Guid>,
      IAssociationQueryService<Indicator, Category, Guid>
{
    // متدهای خاص IndicatorCategory در آینده اینجا اضافه می‌شوند
}