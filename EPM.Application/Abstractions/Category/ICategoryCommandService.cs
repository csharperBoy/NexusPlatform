using Core.Domain.Common;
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
        
        Task SaveAsync();
        Task<Guid> CreateAsync(string code, string title, CategoryType? type, Guid? parentId, byte? orderNum, string? description);
        Task DeleteAsync(Guid id);
        Task<bool> UpdateAsync(Guid id, Optional<string> code, Optional<string> title, Optional<CategoryType> type, Optional<Guid?> parentId, Optional<byte?> orderNum, Optional<string?> description);
    }
}
