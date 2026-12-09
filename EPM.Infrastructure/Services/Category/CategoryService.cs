using Azure.Core;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.DTOs;
using Core.Shared.Results;
using DocumentFormat.OpenXml.Spreadsheet;
using EPM.Application.Abstractions;
using EPM.Application.Abstractions.Category;
using EPM.Application.Commands.Category;
using EPM.Application.DTOs.Category;
using EPM.Application.DTOs.Indicator;
using EPM.Application.Events.Category;
using EPM.Application.Helper;
using EPM.Application.Specifications.Category;
using EPM.Domain.Enums;
using EPM.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.Extensions.Logging;
using System.Text.Json;
using CategoryEntity = EPM.Domain.Entities.Category;

namespace EPM.Infrastructure.Services.Category
{
    public class CategoryService : ICategoryCommandService, ICategoryQueryService
    {
        private readonly IEpmUnitOfWork<EpmDbContext> _uow;
        private readonly ICachePublicService _cache;
        private readonly ILogger<CategoryService> _logger;

        public CategoryService(IEpmUnitOfWork<EpmDbContext> uow, ICachePublicService cache, ILogger<CategoryService> logger)
        {
            _uow = uow;
            _cache = cache;
            _logger = logger;
        }
        #region Command



        public async Task<Guid> CreateAsync(CreateCategoryCommand command)
        {
            // ParentId در این لایه باید از قبل resolve شده باشد (Guid یا null)
            Guid? parentId = null;
            if (!string.IsNullOrWhiteSpace(command.ParentId))
            {
                if (!Guid.TryParse(command.ParentId, out var parsed))
                    throw new ArgumentException(
                        $"ParentId نامعتبر است: '{command.ParentId}'. " +
                        "ParentId باید در Handler به Guid واقعی resolve شده باشد.");

                parentId = parsed;
            }

            var category = new CategoryEntity(
                _Code: command.Code,
                _Title: command.Title,
                _Type: command.Type,
                _OrderNum: command.OrderNum,
                _Description: command.Description,
                _ParentId: parentId);

            await _uow.Categories.AddAsync(category);
            _logger.LogDebug("Created category {CategoryId}", category.Id);
            category.AddDomainEvent(new ChangeCategoryEvent(category.Id));

            return category.Id;
        }
        public async Task<bool> UpdateAsync(UpdateCategoryCommand command)
        {
            var category = await _uow.Categories.GetByIdAsync(command.Id);
            if (category is null || category.IsRemove)
                throw new KeyNotFoundException($"Category '{command.Id}' was not found.");

            bool hasChanges = category.ApplyChange(command.Code, command.Title, command.Type, command.ParentId, command.OrderNum, command.Description);

            if (hasChanges)
            {
                category.Touch();
                await _uow.Categories.UpdateAsync(category);
                _logger.LogDebug("Updated category {CategoryId}", command.Id);
                category.AddDomainEvent(new ChangeCategoryEvent(category.Id));

            }

            return hasChanges;
        }
        public async Task DeleteAsync(DeleteCategoryCommand command)
        {
            var category = await _uow.Categories.GetByIdAsync(command.Id);
            if (category is null)
                throw new KeyNotFoundException($"Category '{command.Id}' was not found.");

            await category.SoftRemove();
            await _uow.Categories.UpdateAsync(category);
            _logger.LogDebug("Logically deleted category {CategoryId}", command.Id);
            category.AddDomainEvent(new ChangeCategoryEvent(category.Id));

        }

        public async Task SaveAsync()
        {
            await _uow.SaveChangesAsync();
            await removeCache();
        }

        #endregion
        #region Query

        public async Task<PagedResult<CategoryDto>> GetListAsync(string? search, int? take = null, int? skip = null)
        {
            #region validate

            // 1. اعتبارسنجی ورودی‌ها را قبل از هر کاری انجام دهید
            if (take < 0)
                throw new ArgumentOutOfRangeException(nameof(take), "Take must be zero or greater.");
            if (skip < 0)
                throw new ArgumentOutOfRangeException(nameof(skip), "Skip must be zero or greater.");

            #endregion
            #region cache search

            // 2. ساخت یک شیء ناشناس (Anonymous Object) از پارامترهای ورودی
            // این کار تضمین می‌کند که تمام پارامترهای مؤثر در نتیجه، در کلید لحاظ شوند.
            var cacheKeyPayload = new { search, take, skip };

            // 3. سریالایز کردن شیء به JSON برای ساخت یک رشته منحصربه‌فرد
            // استفاده از JsonSerializer به طور خودکار مقادیر null را نیز مدیریت می‌کند.
            var serializedParams = JsonSerializer.Serialize(cacheKeyPayload);

            // 4. ساخت کلید نهایی با ترکیب یک پیشوند ثابت و پارامترهای سریالایزشده
            // استفاده از پیشوند (مثل "Category:List") برای جلوگیری از تداخل با کلیدهای دیگر
            var cacheKey = $"{EpmCacheKeyHelper.epm_Category_GetList}:{serializedParams}";

            // 5. تلاش برای خواندن از کش با کلید جدید و منحصربه‌فرد

            var cached = await _cache.GetAsync<PagedResult<CategoryDto>>(cacheKey);
            if (cached != null)
            {
                _logger.LogDebug("Cache hit for key: {CacheKey}", cacheKey);
                return cached;
            }

            #endregion
            #region search

            // 6. در صورت عدم وجود در کش، کوئری به دیتابیس اجرا می‌شود
            var (entities, total) = await _uow.CategorySpecs.FindBySpecAsync(new CategorySearchSpec(search, take, skip));

            var items = entities
                .Select(entity => new CategoryDto
                {
                    Id = entity.Id,
                    Type = entity.Type,
                    ParentId = entity.ParentId,
                    Code = entity.Code,
                    Title = entity.Title,
                    OrderNum = entity.OrderNum,
                    Description = entity.Description,
                    Permissions = new Core.Shared.Results.RecordPermissions(true, true, null) // فرض بر این است که کاربر مجوزهای ویرایش و حذف را دارد. در صورت نیاز، این بخش باید با منطق واقعی مجوزها جایگزین شود.
                }).ToList();

            #endregion
            #region cache set
            var result = new PagedResult<CategoryDto>(items, total);
            // 7. ذخیره نتیجه در کش با همان کلید منحصربه‌فرد
            await _cache.SetAsync(cacheKey, result, TimeSpan.FromMinutes(30));

            #endregion

            return result;
        }
        public async Task<IReadOnlyList<TreeSelectionListDto>> GetSelectionListAsync(string? search)
        {

            #region cache search
            var cacheKeyPayload = new { search };

            var serializedParams = JsonSerializer.Serialize(cacheKeyPayload);

            var cacheKey = $"{EpmCacheKeyHelper.epm_Category_GetSelectionList}:{serializedParams}";

            var cached = await _cache.GetAsync<IReadOnlyList<TreeSelectionListDto>>(cacheKey);
            if (cached != null)
            {
                _logger.LogDebug("Cache hit for key: {CacheKey}", cacheKey);
                return cached;
            }

            #endregion
            #region search

            var query = await _uow.CategorySpecs.ListBySpecAsync(new CategorySearchSpec(search, null, null));

            var categories = query
                .Select(x => new TreeSelectionListDto(x.Id.ToString(), x.Title, x.ParentId.ToString()))
                .ToList();

            #endregion
            #region cache set

            // 7. ذخیره نتیجه در کش با همان کلید منحصربه‌فرد
            await _cache.SetAsync(cacheKey, categories, TimeSpan.FromMinutes(30));

            #endregion
            return categories;
        }

        #endregion

        #region Helper
        private async Task removeCache()
        {

            await _cache.RemoveByPatternAsync($"{EpmCacheKeyHelper.epm_Category}:*");
        }
        #endregion
    }
}
