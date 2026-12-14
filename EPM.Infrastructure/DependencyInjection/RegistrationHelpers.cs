using Microsoft.Extensions.DependencyInjection;

namespace EPM.Infrastructure.DependencyInjection;

internal static class RegistrationHelpers
{
    /// <summary>
    /// ثبت یک concrete service و همه‌ی interfaceهایش با یک instance.
    /// برای جلوگیری از تکرار registrationهای base interface که DI traverse نمی‌کند.
    /// </summary>
    public static IServiceCollection AddEntityService<TConcrete>(
        this IServiceCollection services,
        params Type[] interfaceTypes)
        where TConcrete : class
    {
        services.AddScoped<TConcrete>();
        foreach (var interfaceType in interfaceTypes)
        {
            services.AddScoped(interfaceType, sp => sp.GetRequiredService<TConcrete>());
        }
        return services;
    }
}