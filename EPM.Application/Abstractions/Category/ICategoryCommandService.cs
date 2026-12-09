using Core.Domain.Common;
using EPM.Application.Commands.Category;
using EPM.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace EPM.Application.Abstractions.Category
{    
    public interface ICategoryCommandService
    {
        
        Task<Guid> CreateAsync(CreateCategoryCommand command);
        Task<bool> UpdateAsync(UpdateCategoryCommand command);
        Task DeleteAsync(DeleteCategoryCommand command);
        Task SaveAsync();
    }
}
