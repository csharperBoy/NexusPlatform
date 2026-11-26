using EPM.Presentation.Controllers;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using System.Reflection;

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

        services.AddMediatR(cfg =>
        {
            cfg.RegisterServicesFromAssembly(
                Assembly.Load("Epm.Application"));
        });

        return services;
    }
}