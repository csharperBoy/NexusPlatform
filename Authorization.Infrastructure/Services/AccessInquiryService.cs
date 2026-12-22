using Core.Application.Abstractions.Authorization.PublicService;
using Core.Application.Provider;
using Core.Shared.DTOs.Authorization;
using Core.Shared.Enums.Authorization;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Authorization.Infrastructure.Services
{
    
    public class AccessInquiryService : IAccessInquiryService
    {
        private readonly IUserDataContextProvider _provider;
        private readonly IPermissionEvaluator _evaluator;

        public AccessInquiryService(
            IUserDataContextProvider provider,
            IPermissionEvaluator evaluator)
        {
            _provider = provider;
            _evaluator = evaluator;
        }

        public async Task<AccessInquiryResult> EvaluateAsync(
            Guid userId,
            string resourceKey,
            IReadOnlyList<PermissionAction>? actions,
            IReadOnlyDictionary<string, object?> contextValues,
            CancellationToken ct = default)
        {
            // ─── Build context for the user ───
            var context = await _provider.BuildAsync(userId, ct);

            var actionsToCheck = actions ?? new List<PermissionAction>
        {
            PermissionAction.Read,
            PermissionAction.Create,
            PermissionAction.Update,
            PermissionAction.Delete,
            PermissionAction.Export,
        };

            var allApplied = new Dictionary<Guid, AppliedPermission>();
            var decisions = new List<ActionDecision>();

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
                    // dedupe by permissionId — merge AppliedPermissions from multiple actions
                    if (!allApplied.ContainsKey(ap.PermissionId))
                        allApplied[ap.PermissionId] = ap;
                }
            }

            return new AccessInquiryResult
            {
                UserId = userId,
                ResourceKey = resourceKey,
                Decisions = decisions,
                AppliedPermissions = allApplied.Values.ToList(),
            };
        }
    }
}
