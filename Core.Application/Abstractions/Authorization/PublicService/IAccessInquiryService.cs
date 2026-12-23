using Core.Application.Context;
using Core.Shared.DTOs.Authorization;
using Core.Shared.Enums.Authorization;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Core.Application.Abstractions.Authorization.PublicService;

public interface IAccessInquiryService
{
    /// <summary>
    /// Build user context برای user دلخواه — یک‌بار. برای batch evaluation استفاده شود.
    /// </summary>
    Task<UserDataContext> BuildUserContextAsync(
        Guid userId, CancellationToken ct = default);

    /// <summary>
    /// pure evaluation — بدون I/O. caller می‌تواند یک context را چند بار evaluate کند.
    /// </summary>
    AccessInquiryResult Evaluate(
        UserDataContext context,
        string resourceKey,
        IReadOnlyList<PermissionAction>? actions,
        IReadOnlyDictionary<string, object?> contextValues);

    /// <summary>
    /// convenience — build user context + evaluate (یک‌بار).
    /// </summary>
    Task<AccessInquiryResult> EvaluateAsync(
        Guid userId,
        string resourceKey,
        IReadOnlyList<PermissionAction>? actions,
        IReadOnlyDictionary<string, object?> contextValues,
        CancellationToken ct = default);
}