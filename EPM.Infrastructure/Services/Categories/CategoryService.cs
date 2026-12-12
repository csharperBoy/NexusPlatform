using Core.Application.Abstractions;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.Abstractions.Categories;
using EPM.Application.Commands.Categories;
using EPM.Application.DTOs.Categories;
using EPM.Application.Events.Categories;
using EPM.Application.Helper;
using EPM.Application.Specifications.Category;
using EPM.Domain.Entities;
using EPM.Infrastructure.Data;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Services;

namespace EPM.Infrastructure.Services.Categories;

public class CategoryService
    : TreeEntityServiceBase<EpmDbContext, Category, CategoryDto, Guid, CreateCategoryCommand, UpdateCategoryCommand>,
      ICategoryService        
{
    public CategoryService(
        IRepository<EpmDbContext, Category, Guid> repository,
        IUnitOfWork<EpmDbContext> unitOfWork,
        ISpecificationRepository<Category, Guid> specs,
        ICachePublicService cache,
        ILogger<CategoryService> logger)
        : base(repository, unitOfWork, specs, cache, logger) { }

    protected override string CacheKeyPrefix => EpmCacheKeyHelper.epm_Category;

    protected override Category CreateEntity(CreateCategoryCommand cmd)
    {
        Guid? parentId = null;
        if (!string.IsNullOrWhiteSpace(cmd.ParentId) && Guid.TryParse(cmd.ParentId, out var parsed))
            parentId = parsed;
        // برای single-create اعتبارسنجی در CreateCategoryCommandHandler انجام شده.
        // برای batch، parent قبلاً در BatchCreateTreeCommandHandler به GUID واقعی resolve شده.
        return new Category(
            _Code: cmd.Code,
            _Type: cmd.Type,
            _ParentId: parentId,
            _Title: cmd.Title,
            _OrderNum: cmd.OrderNum,
            _Description: cmd.Description);
    }

    protected override bool ApplyChanges(Category entity, UpdateCategoryCommand cmd)
        => entity.ApplyChange(cmd.Code, cmd.Title, cmd.Type, cmd.ParentId, cmd.OrderNum, cmd.Description);

    protected override void RaiseChangeEvent(Category entity)
        => entity.AddDomainEvent(new ChangeCategoryEvent(entity.Id));

    protected override CategoryDto MapToDto(Category entity) => new()
    {
        Id = entity.Id,
        Type = entity.Type,
        ParentId = entity.ParentId,
        Code = entity.Code,
        Title = entity.Title,
        OrderNum = entity.OrderNum,
        Description = entity.Description,
        Permissions = new RecordPermissions(true, true, null)
    };

    protected override SelectionListDto MapToSelection(Category entity)
        => new(entity.Id.ToString(), entity.Title ?? string.Empty);

    protected override TreeSelectionListDto MapToTreeSelection(Category entity)
        => new(entity.Id.ToString(), entity.Title ?? string.Empty, entity.ParentId?.ToString());

    protected override Core.Domain.Specifications.ISpecification<Category> CreateSearchSpec(IFlatListQuery query)
    => new CategorySearchSpec(query.Search, query.Take, query.Skip);
}