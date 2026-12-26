using Lookup.Presentation.Controllers;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Lookup.Presentation.DependencyInjection;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection Lookup_AddPresentation(
        this IServiceCollection services, IConfiguration configuration)
    {
        services.AddControllers()
            .AddApplicationPart(typeof(LookupController).Assembly)
            .AddControllersAsServices();

        return services;
    }
}