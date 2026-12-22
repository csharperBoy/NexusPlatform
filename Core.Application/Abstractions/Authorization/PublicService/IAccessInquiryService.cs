using Core.Shared.DTOs.Authorization;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Core.Application.Abstractions.Authorization.PublicService
{
   
    /// <summary>
    /// ارزیابی کامل مجوزهای یک کاربر روی یک resource در یک context مشخص.
    /// برای صفحه‌ی «استعلام دسترسی» استفاده می‌شود.
    /// </summary>
    public interface IAccessInquiryService
    {
        /// <summary>
        /// ارزیابی مجوزهای یک user روی یک resource در context داده‌شده.
        /// - actions: null → همه‌ی actionها (Read, Create, Update, Delete, Export)
        /// - contextValues: کلید/مقدار برای rule evaluation (مثل Indicator fields)
        /// </summary>
        Task<AccessInquiryResult> EvaluateAsync(
            Guid userId,
            string resourceKey,
            IReadOnlyList<Core.Shared.Enums.Authorization.PermissionAction>? actions,
            IReadOnlyDictionary<string, object?> contextValues,
            CancellationToken ct = default);
    }
}
