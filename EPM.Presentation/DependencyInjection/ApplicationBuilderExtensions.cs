using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace EPM.Presentation.DependencyInjection
{

    public static class ApplicationBuilderExtensions
    {
        // 📌 متد اصلی برای استفاده در Startup
        public static async Task<IApplicationBuilder> Epm_UsePresentation(this IApplicationBuilder app)
        {

            app.UseExceptionHandler();
            return app;
        }
    }
}
