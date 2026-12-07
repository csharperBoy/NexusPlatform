using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.DTOs.Category;
using EPM.Application.DTOs.Indicator;
using EPM.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
namespace EPM.Application.Abstractions.Indicator
{
    public interface IIndicatorQueryService
    {
        Task<PagedResult<IndicatorDto>> GetListAsync(string? search, int? take, int? skip);
        Task<IReadOnlyList<SelectionListDto>> GetSelectionListAsync(string? search);
    }
}
