using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Template.Infrastructure.DependencyInjection;

public static class ServiceCollectionExtensions
{
    /// <summary>
    /// رجیستر Template.Infrastructure. برای آینده:
    /// base repository برای الگوهای EF، ابزارهای caching مشترک، و ...
    /// </summary>
    public static IServiceCollection Template_AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        return services;
    }
}