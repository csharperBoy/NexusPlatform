using Core.Infrastructure.Data;
using Core.Infrastructure.Database.Configurations;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
namespace Lookup.Infrastructure.Data
{


    public class LookupDbContext : Base_DbContext
    {
        public LookupDbContext(
            DbContextOptions<LookupDbContext> options,
            IServiceProvider serviceProvider)
            : base(options, serviceProvider)
        {
        }
        public LookupDbContext(DbContextOptions<LookupDbContext> options)
      : base(options, new ServiceCollection().BuildServiceProvider()) 
        {
        }
        //public virtual DbSet<Assignment> Assignments { get; set; }
       
        public override void EnsureTriggers(CancellationToken cancellationToken = default(CancellationToken))
        {
            //EnsureTrigger("Lookup.Infrastructure.SqlScript", "CreateAssignmentTrigger.sql", "trg_Assignments_CheckOverlap");
        }
        public override void EnsureViews(CancellationToken cancellationToken = default)
        {
            //EnsureView("Lookup.Infrastructure.SqlScript", "CreateEmploymentInfoViewScript.sql", "Employment_Info_View","lookup");
        }
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);
            
            modelBuilder.HasDefaultSchema("lookup");

            modelBuilder.ApplyConfiguration(new OutboxMessageConfiguration("lookup"));
            //modelBuilder.ApplyConfiguration(new AssignmentConfiguration());
            

        }
    }

}
