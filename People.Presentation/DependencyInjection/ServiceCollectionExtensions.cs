

using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using People.Presentation.Controllers;

namespace People.Presentation.DependencyInjection
{
    public static class ServiceCollectionExtensions
    {
        public static IServiceCollection People_AddPresentation(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddControllers()
           .AddApplicationPart(typeof(PersonController).Assembly)
           .AddControllersAsServices();

            return services;
        }
    }
}
