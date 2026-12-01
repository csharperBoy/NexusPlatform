using Core.Application.Abstractions;
using Core.Application.Abstractions.Events;
using Core.Infrastructure.Repositories;
using EPM.Application.Abstractions;
using EPM.Application.Abstractions.Category;
using EPM.Application.Abstractions.Indicator;
using EPM.Domain.Entities;
using EPM.Infrastructure.Data;
using EPM.Infrastructure.Services.Category;
using EPM.Infrastructure.Services.Indicator;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
namespace EPM.Infrastructure.DependencyInjection
{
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

            // ─── Unit of Work ───
            services.AddScoped<ICategoryCommandService, CategoryService>();
            services.AddScoped<ICategoryQueryService, CategoryService>();

            services.AddScoped<IIndicatorCommandService, IndicatorService>();
            services.AddScoped<IIndicatorQueryService, IndicatorService>();

            services.AddScoped<IEpmUnitOfWork<EpmDbContext>, EpmUnitOfWork>();

            services.AddHostedService<ModuleInitializer>();

            // 📌 رجیستر OutboxProcessor برای پردازش رویدادهای دامنه
            var registration = services.BuildServiceProvider()
                                       .GetRequiredService<IOutboxProcessorRegistration>();
            registration.AddOutboxProcessor<EpmDbContext>(services);

            return services;
        }
    }
}