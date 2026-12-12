using EPM.Presentation.Controllers;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Template.Presentation.DependencyInjection;

namespace EPM.Presentation.DependencyInjection;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection Epm_AddPresentation(
        this IServiceCollection services, IConfiguration configuration)
    {
        services.AddControllers()
            .AddApplicationPart(typeof(CategoryController).Assembly)
            .AddControllersAsServices();

        return services;
    }
}