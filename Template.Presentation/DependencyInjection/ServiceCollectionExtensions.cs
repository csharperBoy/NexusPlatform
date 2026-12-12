using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Template.Presentation.ExceptionHandlers;

namespace Template.Presentation.DependencyInjection;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection Template_AddPresentation(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddExceptionHandler<GlobalExceptionHandler>();
        services.AddProblemDetails();
        return services;
    }
}