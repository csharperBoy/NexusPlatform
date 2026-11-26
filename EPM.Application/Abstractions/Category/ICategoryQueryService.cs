using Core.Shared.DTOs;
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
        Task<IReadOnlyList<CategoryDto>> GetListAsync(string? search, int? take, int? skip);
        Task<IReadOnlyList<TreeSelectionListDto>> GetSelectionListAsync(string? search);
    }
}
