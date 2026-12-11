using EPM.Presentation.Controllers;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace EPM.Presentation.DependencyInjection;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection Epm_AddPresentation(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddControllers()
            .AddApplicationPart(typeof(CategoryController).Assembly)
            .AddControllersAsServices();

        // MediatR registration is handled by Epm_AddApplication() in Application layer.
        // No need to duplicate here.
        return services;
    }
}