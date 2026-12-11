using Core.Application.Abstractions;
using Core.Application.Abstractions.Events;
using Core.Infrastructure.Repositories;
using EPM.Application.Abstractions;
using EPM.Application.Abstractions.Indicators;
using EPM.Application.Commands.Categories;
using EPM.Application.Commands.Indicators;
using EPM.Application.DTOs.Categories;
using EPM.Application.DTOs.Indicators;
using EPM.Domain.Entities;
using EPM.Infrastructure.Data;
using EPM.Infrastructure.Services.Categories;
using EPM.Infrastructure.Services.IndicatorCategories;
using EPM.Infrastructure.Services.Indicators;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Template.Application.Abstractions;

namespace EPM.Infrastructure.DependencyInjection;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection Epm_AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var conn = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("DefaultConnection missing");

        /* ═══════════ DbContext ═══════════ */
        var migrationsAssembly = typeof(EpmDbContext).Assembly.GetName().Name;
        services.AddDbContext<EpmDbContext>((sp, opts) =>
        {
            opts.UseSqlServer(conn, b =>
            {
                b.MigrationsAssembly(migrationsAssembly);
                b.MigrationsHistoryTable("__EpmMigrationsHistory", "epm");
            });
        });

        /* ═══════════ Repositories — Direct ═══════════ */
        services.AddScoped<IRepository<EpmDbContext, Indicator, Guid>,
            EfRepository<EpmDbContext, Indicator, Guid>>();
        services.AddScoped<IRepository<EpmDbContext, IndicatorCategory, Guid>,
            EfRepository<EpmDbContext, IndicatorCategory, Guid>>();
        services.AddScoped<IRepository<EpmDbContext, IndicatorValue, Guid>,
            EfRepository<EpmDbContext, IndicatorValue, Guid>>();
        services.AddScoped<IRepository<EpmDbContext, Category, Guid>,
            EfRepository<EpmDbContext, Category, Guid>>();
        services.AddScoped<IRepository<EpmDbContext, ClaimUserOnIndicator, Guid>,
            EfRepository<EpmDbContext, ClaimUserOnIndicator, Guid>>();
        services.AddScoped<IRepository<EpmDbContext, MapItem, Guid>,
            EfRepository<EpmDbContext, MapItem, Guid>>();

        /* ═══════════ Repositories — Specification ═══════════ */
        services.AddScoped<ISpecificationRepository<Indicator, Guid>,
            EfSpecificationRepository<EpmDbContext, Indicator, Guid>>();
        services.AddScoped<ISpecificationRepository<IndicatorCategory, Guid>,
            EfSpecificationRepository<EpmDbContext, IndicatorCategory, Guid>>();
        services.AddScoped<ISpecificationRepository<IndicatorValue, Guid>,
            EfSpecificationRepository<EpmDbContext, IndicatorValue, Guid>>();
        services.AddScoped<ISpecificationRepository<Category, Guid>,
            EfSpecificationRepository<EpmDbContext, Category, Guid>>();
        services.AddScoped<ISpecificationRepository<ClaimUserOnIndicator, Guid>,
            EfSpecificationRepository<EpmDbContext, ClaimUserOnIndicator, Guid>>();
        services.AddScoped<ISpecificationRepository<MapItem, Guid>,
            EfSpecificationRepository<EpmDbContext, MapItem, Guid>>();

        /* ═══════════ Unit of Work ═══════════ */
        services.AddScoped<IEpmUnitOfWork<EpmDbContext>, EpmUnitOfWork>();
        services.AddScoped<IUnitOfWork<EpmDbContext >, EfUnitOfWork<EpmDbContext>>();

        /* ═══════════ Application Services (concrete + interfaces) ═══════════ */

        // --- Category ---
        services.AddScoped<CategoryService>();
        services.AddScoped<IFlatCommandService<Category, Guid, CreateCategoryCommand, UpdateCategoryCommand>>(
            sp => sp.GetRequiredService<CategoryService>());
        services.AddScoped<ITreeQueryService<Category, CategoryDto, Guid>>(
            sp => sp.GetRequiredService<CategoryService>());
        services.AddScoped<IFlatQueryService<Category, CategoryDto, Guid>>(
            sp => sp.GetRequiredService<CategoryService>());

        // --- Indicator ---
        services.AddScoped<IndicatorService>();
        services.AddScoped<IFlatCommandService<Indicator, Guid, CreateIndicatorCommand, UpdateIndicatorCommand>>(
            sp => sp.GetRequiredService<IndicatorService>());
        services.AddScoped<IFlatQueryService<Indicator, IndicatorDto, Guid>>(
            sp => sp.GetRequiredService<IndicatorService>());
        services.AddScoped<IIndicatorQueryService>(
            sp => sp.GetRequiredService<IndicatorService>());

        // --- IndicatorCategory (Association) ---
        services.AddScoped<IndicatorCategoryService>();
        services.AddScoped<IAssociationSyncService<Indicator, Category, Guid>>(
            sp => sp.GetRequiredService<IndicatorCategoryService>());
        services.AddScoped<IAssociationQueryService<Indicator, Category, Guid>>(
            sp => sp.GetRequiredService<IndicatorCategoryService>());

        /* ═══════════ Background services ═══════════ */
        services.AddHostedService<ModuleInitializer>();

        var registration = services.BuildServiceProvider()
                                   .GetRequiredService<IOutboxProcessorRegistration>();
        registration.AddOutboxProcessor<EpmDbContext>(services);

        return services;
    }
}