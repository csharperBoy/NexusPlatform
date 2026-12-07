using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.DTOs.Category;
using EPM.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
namespace EPM.Application.Abstractions.Category
{
    public interface ICategoryQueryService
    {
        Task<PagedResult<CategoryDto>> GetListAsync(string? search, int? take = null, int? skip = null);
        Task<IReadOnlyList<TreeSelectionListDto>> GetSelectionListAsync(string? search);
    }
}
