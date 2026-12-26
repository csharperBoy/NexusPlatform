using Lookup.Infrastructure.Data;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
namespace Lookup.Infrastructure.DependencyInjection
{
    

    public static class HealthCheckExtensions
    {
        public static IServiceCollection Lookup_AddHealthChecks(this IServiceCollection services, IConfiguration config)
        {
            // 📌 گرفتن Connection String (در صورت نیاز برای Health Checkهای سفارشی)
            var conn = config.GetConnectionString("DefaultConnection");

            // 📌 اضافه کردن Health Check برای دیتابیس SampleDbContext
            services.AddHealthChecks()
                    .AddDbContextCheck<LookupDbContext>("LookupDatabase");

            return services;
        }
    }
}
