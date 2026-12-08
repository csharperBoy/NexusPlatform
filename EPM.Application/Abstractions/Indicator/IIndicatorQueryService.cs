using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.DTOs.Category;
using EPM.Application.DTOs.Indicator;
using EPM.Domain.Entities;
using EPM.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
namespace EPM.Application.Abstractions.Indicator
{
    public interface IIndicatorQueryService
    {
        Task<PagedResult<IndicatorDto>> GetListAsync(string? search, IndicatorType? type = null, DateTime? effectiveFrom = null, int? take=null, int? skip = null, string? sortBy = null, string? sortDirection = null);
        Task<IReadOnlyList<SelectionListDto>> GetSelectionListAsync(string? search);
    }
}
