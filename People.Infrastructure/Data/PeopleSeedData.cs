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
using Microsoft.Extensions.Logging;

namespace People.Infrastructure.Data
{
    public static class PeopleSeedData
    {
        /* ═══════════════════ Resources ═══════════════════ */

        private static List<ResourceDto> GetPeopleResourceDefinitions()
        {
            return new List<ResourceDto>
            {
                new()
                {
                    Key = "people",
                    Name = "people",
                    Type = ResourceType.Module,
                    Category = ResourceCategory.System,
                    Description = "people management module",
                    DisplayOrder = 3000,
                    Icon = "shield",
                    Children = new List<ResourceDto>
                    {
                        new()
                        {
                            Key = "people.person",
                            Name = "people person",
                            Type = ResourceType.Data,
                            Category = ResourceCategory.System,
                            Description = "people person management",
                            DisplayOrder = 3001,
                            Icon = "list",
                        },
                        new()
                        {
                            Key = "people.party",
                            Name = "people party",
                            Type = ResourceType.Data,
                            Category = ResourceCategory.System,
                            Description = "people party management",
                            DisplayOrder = 3002,
                            Icon = "list",
                        }
                    }
                }
            };
        }

        /* ═══════════════════ Permissions ═══════════════════ */

        private static List<PermissionDto> GetPeoplePermissionDefinitions(Guid roleId)
        {
            static PermissionDto FullAccess(string resourceKey, Guid roleId, string description)
                => new()
                {
                    ResourceKey = resourceKey,
                    Action = PermissionAction.Full,
                    Scopes = new List<ScopeDto> { new() { scope = ScopeType.All } },
                    Effect = PermissionEffect.allow,
                    AssigneeType = AssigneeType.Role,
                    AssigneeId = roleId,
                    Description = description
                };

            return new List<PermissionDto>
            {
                FullAccess("people.person", roleId, "Full access to person"),
                FullAccess("people.party", roleId, "Full access to party"),
            };
        }

        /* ═══════════════════ Seed: Authorization ═══════════════════ */

        public static async Task SeedPeopleForAuthorizationAsync(
            IResourcePublicService resourcePublicService,
            IPermissionPublicService permissionPublicService,
            IRolePublicService roleService,
            ILogger logger,
            CancellationToken cancellationToken = default)
        {
            logger.LogInformation("🚀 Starting People module seeding (Authorization)...");

            try
            {
                if (!ModuleHelper.IsActive(ModuleEnum.People))
                {
                    logger.LogInformation(
                        "People module is disabled; skipping authorization seed.");
                    return;
                }

                // 1. Resources
                var resources = GetPeopleResourceDefinitions();
                await resourcePublicService.SyncModuleResourcesAsync(resources, cancellationToken);
                logger.LogInformation("✅ People resources synced.");

                // 2. Permissions
                var adminRoleId = await roleService.GetAdminRolePermissionAssigneeIdAsync(cancellationToken);

                var permissions = GetPeoplePermissionDefinitions(adminRoleId);
                await permissionPublicService.SeedRolePermissionsAsync(permissions, cancellationToken);
                logger.LogInformation("✅ People permissions seeded.");
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "❌ Error during People authorization seeding");
                throw;
            }
        }

        /* ═══════════════════ Menus ═══════════════════ */

        private static List<MenuDto> GetPeopleMenuDefinitions()
        {
            return new List<MenuDto>
            {
                new()
                {
                    Title = "مدیریت اشخاص سازمانی",
                    Description = "مدیریت اشخاص سازمانی",
                    Icon = Icon.Folder.GetIconString(),
                    Order = 100,
                    Key = "people",
                    ParentKey = null,
                    Path = "/people",
                    Children = new List<MenuDto>
                    {
                        new()
                        {
                            Title = "اشخاص",
                            Description = "مدیریت اشخاص",
                            Icon = Icon.Folder.GetIconString(),
                            Order = 101,
                            Key = "people.party",
                            ParentKey = "people",
                            Path = "/people/party"
                        }
                    }
                }
            };
        }

        public static async Task SeedPeoplesForNavigationAsync(
            IMenuPublicService menuPublicService,
            ILogger logger,
            CancellationToken cancellationToken = default)
        {
            logger.LogInformation("🚀 Starting People module seeding (Navigation)...");

            try
            {
                if (!ModuleHelper.IsActive(ModuleEnum.People))
                {
                    logger.LogInformation(
                        "People module is disabled; skipping navigation seed.");
                    return;
                }

                var menus = GetPeopleMenuDefinitions();
                await menuPublicService.SyncModuleMenusAsync(menus, cancellationToken);
                logger.LogInformation("✅ People menus synced.");
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "❌ Error during People navigation seeding");
                throw;
            }
        }


    }
}