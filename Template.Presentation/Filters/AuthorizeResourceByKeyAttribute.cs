using Core.Application.Abstractions.Authorization.Processor;
using Core.Application.Context;
using Core.Application.Provider;
using Core.Presentation.Filters;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Mvc.Filters;
using System.Collections.Concurrent;
using System.Reflection;
using Template.Presentation.Attributes;

namespace Template.Presentation.Filters;

[AttributeUsage(AttributeTargets.Method, AllowMultiple = true, Inherited = true)]
public sealed class AuthorizeResourceByKeyAttribute : TypeFilterAttribute
{
    public AuthorizeResourceByKeyAttribute(string action = "View")
        : base(typeof(AuthorizeResourceByKeyFilter))
    {
        Arguments = new object[] { action };
    }
}

public sealed class AuthorizeResourceByKeyFilter : IAsyncAuthorizationFilter
{
    private static readonly ConcurrentDictionary<Type, string> _keyCache = new();

    private readonly IAuthorizationProcessor _authorizationChecker;
    private readonly IUserDataContextProvider _provider;
    private readonly UserDataContext _userDataContext;
    private readonly string _action;

    public AuthorizeResourceByKeyFilter(
        IAuthorizationProcessor authorizationChecker,
        IHttpContextAccessor httpContext,
        IUserDataContextProvider provider,
        UserDataContext userDataContext,
        string action)
    {
        _authorizationChecker = authorizationChecker;
        _provider = provider;
        _userDataContext = userDataContext;
        _action = action;
    }

    public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        var controllerType = ResolveControllerType(context.ActionDescriptor);
        var resourceKey = ResolveResourceKey(controllerType);

        await _provider.SetUserData(context.HttpContext.RequestAborted);
        var userId = _userDataContext.UserId;

        if (userId == null || userId == Guid.Empty)
        {
            context.Result = new UnauthorizedResult();
            return;
        }

        var hasAccess = await _authorizationChecker.CheckAccessAsync(resourceKey, _action);
        if (!hasAccess)
        {
            context.Result = new ForbidResult();
        }
    }

    private static Type ResolveControllerType(ActionDescriptor descriptor)
    {
        if (descriptor is ControllerActionDescriptor cad)
            return cad.ControllerTypeInfo.AsType();

        throw new InvalidOperationException(
            $"Cannot resolve controller type. ActionDescriptor type '{descriptor.GetType().Name}' " +
            "is not a ControllerActionDescriptor. [AuthorizeResourceByKey] can only be used in MVC controllers.");
    }

    private static string ResolveResourceKey(Type controllerType)
    {
        return _keyCache.GetOrAdd(controllerType, type =>
        {
            var attr = type.GetCustomAttribute<ResourceKeyAttribute>(inherit: false);
            if (attr is null)
                throw new InvalidOperationException(
                    $"Controller '{type.Name}' has no [ResourceKey] attribute. " +
                    $"It must be decorated to use [AuthorizeResourceByKey].");
            return attr.Key;
        });
    }
}