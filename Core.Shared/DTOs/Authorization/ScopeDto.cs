using Core.Shared.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Core.Shared.DTOs.Authorization
{
    public class ScopeDto
    {
        public Guid Id { get; set; }
        public Guid PermissionId { get; set; }
        public ScopeType scope { get; set; }
        public string? JoinEntity { get; set; }
        public string? JoinLocalKey { get; set; }
        public string? JoinForeignKey { get; set; }
    }
}
