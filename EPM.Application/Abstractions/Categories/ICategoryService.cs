using EPM.Application.Commands.Categories;
using EPM.Application.DTOs.Categories;
using EPM.Domain.Entities;
using Template.Application.Abstractions;

namespace EPM.Application.Abstractions.Categories;

public interface ICategoryService
    : ITreeQueryService<Category, CategoryDto, Guid>,
      IFlatCommandService<Category, Guid, CreateCategoryCommand, UpdateCategoryCommand>
{ 
    // متدهای خاص Category در آینده اینجا اضافه می‌شوند
}   