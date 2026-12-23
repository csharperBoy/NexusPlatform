using Core.Application.Abstractions.Authorization.PublicService;
using Core.Application.Context;
using Core.Application.Provider;
using Core.Shared.DTOs.Authorization;
using Core.Shared.Enums.Authorization;

namespace Authorization.Infrastructure.Services;

public class AccessInquiryService : IAccessInquiryService
{
    private static readonly PermissionAction[] DefaultActions =
    {
        PermissionAction.Read,
        PermissionAction.Create,
        PermissionAction.Update,
        PermissionAction.Delete,
        PermissionAction.Export,
    };

    private readonly IUserDataContextProvider _provider;
    private readonly IPermissionEvaluator _evaluator;

    public AccessInquiryService(
        IUserDataContextProvider provider,
        IPermissionEvaluator evaluator)
    {
        _provider = provider;
        _evaluator = evaluator;
    }

    public async Task<UserDataContext> BuildUserContextAsync(
        Guid userId, CancellationToken ct = default)
    {
        return await _provider.BuildAsync(userId, ct);
    }

    public AccessInquiryResult Evaluate(
        UserDataContext context,
        string resourceKey,
        IReadOnlyList<PermissionAction>? actions,
        IReadOnlyDictionary<string, object?> contextValues)
    {
        var actionsToCheck = actions ?? DefaultActions;
        var decisions = new List<ActionDecision>();
        var allApplied = new Dictionary<Guid, AppliedPermission>();

        foreach (var action in actionsToCheck)
        {
            var evaluation = _evaluator.Evaluate(context, resourceKey, action, contextValues);

            decisions.Add(new ActionDecision
            {
                Action = action,
                Decision = evaluation.Decision,
                IsUnconditional = evaluation.IsUnconditional,
                Conditions = evaluation.Conditions.ToList(),
            });

            foreach (var ap in evaluation.AppliedPermissions)
            {
                if (!allApplied.ContainsKey(ap.PermissionId))
                    allApplied[ap.PermissionId] = ap;
            }
        }

        return new AccessInquiryResult
        {
            UserId = context.UserId,
            ResourceKey = resourceKey,
            Decisions = decisions,
            AppliedPermissions = allApplied.Values.ToList(),
        };
    }

    public async Task<AccessInquiryResult> EvaluateAsync(
        Guid userId,
        string resourceKey,
        IReadOnlyList<PermissionAction>? actions,
        IReadOnlyDictionary<string, object?> contextValues,
        CancellationToken ct = default)
    {
        var context = await BuildUserContextAsync(userId, ct);
        return Evaluate(context, resourceKey, actions, contextValues);
    }
}