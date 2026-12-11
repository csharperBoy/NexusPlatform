using Core.Shared.Results;
using EPM.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace EPM.Application.DTOs.Categories
{
    public class CategoryDto: DtoPermissions
    {
        public Guid Id { get; set; }
        public CategoryType Type { get; set; }

        public Guid? ParentId { get; set; }

        public string? Code { get; set; }

        public string? Title { get; set; }

        public int? OrderNum { get; set; }

        public string? Description { get; set; }

    }
}
