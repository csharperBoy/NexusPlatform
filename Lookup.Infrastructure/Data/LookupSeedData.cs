using Core.Application.Abstractions;
using Core.Application.Abstractions.Authorization.PublicService;
using Core.Application.Abstractions.Identity.PublicService;
using Core.Application.Abstractions.Navigation.PublicService;
using Core.Application.Helper;
using Core.Domain.Enums;
using Core.Shared.DTOs.Authorization;
using Core.Shared.DTOs.Navigation;
using Core.Shared.Enums;
using Core.Shared.Enums.Authorization;
using Core.Shared.Enums.Navigation;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace Lookup.Infrastructure.Data
{
  

    public static class LookupSeedData
    {
        // تعریف ساختار درختی منابع ماژول Lookup
        private static List<ResourceDto> GetLookupResourceDefinitions()
        {
            return new List<ResourceDto>
            {
                new()
                {
                    Key = "base.Lookup",
                    Name = "Lookup",
                    Type =ResourceType.Data,
                    Category = ResourceCategory.System,
                    Description = "Lookup management",
                    DisplayOrder = 3000,
                    Icon = "shield"
                    
                }
            };
        }

        // تعریف پرمیشن‌های پیش‌فرض ماژول Lookup
        private static List<PermissionDto> GetLookupPermissionDefinitions(Guid roleId)
        {
            static PermissionDto FullAccess(string resourceKey, Guid roleId, string description)
               => new()
               {
                   ResourceKey = resourceKey,
                   Action = PermissionAction.Full,
                   Scopes = new List<ScopeDto> { new() { scope = ScopeType.All } },
                   Effect = PermissionEffect.Allow,
                   AssigneeType = AssigneeType.Role,
                   AssigneeId = roleId,
                   Description = description
               };

            return new List<PermissionDto>
            {
                FullAccess("base.Lookup", roleId, "Full access to Lookup"),
                
            };
        }
        public static async Task SeedLookupForAuthorizationAsync(
          IResourcePublicService resourcePublicService,
          IPermissionPublicService permissionPublicService,
          IRolePublicService roleService,
          ILogger logger,
          CancellationToken cancellationToken = default)
        {
            logger.LogInformation("🚀 Starting Lookup module seeding...");

            try
            {
                if (ModuleHelper.IsActive(ModuleEnum.Lookup))
                {
                    // 1. ثبت منابع (Resources)
                    // منطق Flatten کردن و ذخیره در دیتابیس کاملاً به ماژول Authorization سپرده شده
                    var resources = GetLookupResourceDefinitions();
                    await resourcePublicService.SyncModuleResourcesAsync(resources, cancellationToken);
                    logger.LogInformation("✅ Lookup resources synced successfully.");

                    // 2. ثبت پرمیشن‌ها (Permissions)
                    // ابتدا آیدی نقش ادمین را از سرویس Identity می‌گیریم
                    //var adminRoleId = await roleService.GetAdminRoleIdAsync(cancellationToken);
                    var adminRoleId = await roleService.GetAdminRolePermissionAssigneeIdAsync(cancellationToken);

                    var permissions = GetLookupPermissionDefinitions(adminRoleId);
                    await permissionPublicService.SeedRolePermissionsAsync(permissions, cancellationToken);
                    logger.LogInformation("✅ Lookup permissions seeded successfully.");
                }
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "❌ Error during Lookup module seeding");
                throw;
            }
        }

        #region For Navigation

        // تعریف ساختار درختی منابع ماژول Lookup
        private static List<MenuDto> GetLookupMenuDefinitions()
        {
            return new List<MenuDto>
            {
                new()
                {
                    Title = "مدیریت اطلاعات پایه",
                    Description = "مدیریت اطلاعات پایه",
                    Icon = Icon.Folder.GetIconString(),
                    Order = 100,
                    Key = "Lookup",
                    ParentKey = null,
                    Path = "/base",
                    Children = new List<MenuDto>
                    {
                        new()
                        {
                            Title = "مدیریت داده های مرتبط",
                            Description = "مدیریت داده های مرتبط",
                            Icon = Icon.Folder.GetIconString(),
                            Order = 101,
                            Key = "base.lookup",
                            ParentKey = "base",
                            Path = "/base/lookup"
                        }
                    }
                }
            };
        }


        // متد اصلی Seed که توسط اپلیکیشن صدا زده می‌شود
        public static async Task SeedLookupsForNavigationAsync(
            IMenuPublicService menuPublicService,
            ILogger logger,
            CancellationToken cancellationToken = default)
        {
            logger.LogInformation("🚀 Starting Lookup module Fot Navigation seeding...");

            try
            {

                // 1. ثبت منو (Menus)
                var menus = GetLookupMenuDefinitions();
                await menuPublicService.SyncModuleMenusAsync(menus, cancellationToken);
                logger.LogInformation("✅ Lookup Menu synced successfully.");

            }
            catch (Exception ex)
            {
                logger.LogError(ex, "❌ Error during Lookup module seeding");
                throw;
            }
        }
        #endregion

        /* public static async Task SeedLookupAsync(
             IUnitOfWork<LookupDbContext> unitOfWork,
             IConfiguration config,
             ILogger logger)
         {
             // 📌 بررسی وجود داده‌ی اولیه
             var exists = await repository.ExistsAsync(e => e.property1 == "SeededValue1");

             if (!exists)
             {
                 // 📌 ایجاد داده‌های اولیه
                 var samples = new List<SampleEntity>
                 {
                     new SampleEntity { property1 = "SeededValue1" },
                     new SampleEntity { property1 = "SeededValue2" }
                 };

                 // 📌 درج داده‌ها با Repository
                 await repository.AddRangeAsync(samples);

                 // 📌 ذخیره تغییرات با UnitOfWork
                 await unitOfWork.SaveChangesAsync();

                 // 📌 ثبت لاگ موفقیت
                 logger.LogInformation("✅ Sample seed data inserted successfully via Repository + UnitOfWork.");
             }
             else
             {
                 // 📌 اگر داده وجود داشت، صرف‌نظر از درج مجدد
                 logger.LogInformation("ℹ️ Sample seed data already exists, skipping.");
             }
         }*/
    }
}
