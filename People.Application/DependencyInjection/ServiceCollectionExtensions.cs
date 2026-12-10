using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;


namespace People.Application.DependencyInjection
{
    public static class ServiceCollectionExtensions
    {
        public static IServiceCollection People_AddApplication(this IServiceCollection services, IConfiguration configuration)
        {
            return services;
        }
    }
}