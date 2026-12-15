using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Core.Shared.DTOs
{
    /// <summary>
    /// لیست انتخابی یکدست برای flat و tree.
    /// - flat: ParentValue = null
    /// - tree: ParentValue = id والد (یا null برای ریشه‌ها)
    /// </summary>
    public record SelectionListDto(
        string Value,
        string Label,
        string? Display = null,
        string? ParentValue = null);
}
