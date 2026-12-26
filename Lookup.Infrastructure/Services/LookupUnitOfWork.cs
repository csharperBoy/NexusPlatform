using Core.Application.Abstractions;
using Core.Application.Abstractions.Events;
using Core.Infrastructure.Repositories;
using Lookup.Application.Interfaces;
using Lookup.Infrastructure.Data;
using Microsoft.Extensions.Logging;

namespace Lookup.Infrastructure.Services
{
    public class LookupUnitOfWork : EfUnitOfWork<LookupDbContext>, ILookupUnitOfWork<LookupDbContext>
    {
        public LookupUnitOfWork(
            //IRepository<LookupDbContext, Assignment, Guid> assignmentRepository,
           
            LookupDbContext dbContext,
            IOutboxService<LookupDbContext> outboxService,
            ILogger<EfUnitOfWork<LookupDbContext>> logger) : base(dbContext, outboxService, logger)
        {
            //AssignmentRepository = assignmentRepository;
           
        }
       
        //public IRepository<LookupDbContext, Assignment, Guid> AssignmentRepository { get; }
       
    }
}
