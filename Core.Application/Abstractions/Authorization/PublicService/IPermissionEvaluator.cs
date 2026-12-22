using Core.Application.Context;
using Core.Shared.DTOs.Authorization;
using Core.Shared.Enums.Authorization;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Core.Application.Abstractions.Authorization.PublicService
{
    
    /// <summary>
    /// evaluator pure — بدون DI، بدون I/O.
    /// context (UserDataContext + contextValues) را می‌گیرد و تصمیم برمی‌گرداند.
    /// </summary>
    public interface IPermissionEvaluator
    {
        ActionEvaluation Evaluate(
            UserDataContext context,
            string resourceKey,
            PermissionAction action,
            IReadOnlyDictionary<string, object?> contextValues);
    }

    public record ActionEvaluation(
        PermissionAction Action,
        string Decision,  // Allow | Deny | Conditional | NoPermission
        bool IsUnconditional,
        IReadOnlyList<string> Conditions,
        IReadOnlyList<AppliedPermission> AppliedPermissions);
}
