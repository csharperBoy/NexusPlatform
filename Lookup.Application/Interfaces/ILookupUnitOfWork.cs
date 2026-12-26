using Core.Application.Abstractions;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Lookup.Application.Interfaces
{
    public interface ILookupUnitOfWork<TContext> : IUnitOfWork<TContext>
        where TContext : DbContext
    {
         //IRepository<TContext,Assignment , Guid> AssignmentRepository { get; }
        
        
    }
}
