using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Template.Application.DependencyInjection;

public static class ServiceCollectionExtensions
{
    /// <summary>
    /// رجیستر Template.Application. برای آینده رجیستر کردن behaviors مشترک.
    /// </summary>
    public static IServiceCollection Template_AddApplication(this IServiceCollection services, IConfiguration configuration)
    {
        return services;
    }
}