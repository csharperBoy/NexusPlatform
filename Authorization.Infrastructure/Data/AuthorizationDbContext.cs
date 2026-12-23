using Authorization.Domain.Entities;
using Authorization.Infrastructure.Configurations;
using Core.Domain.Common;
using Core.Infrastructure.Data;
using Core.Infrastructure.Database.Configurations;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Authorization.Infrastructure.Data
{
    public class AuthorizationDbContext : Base_DbContext
    {
        public override void EnsureTriggers(CancellationToken cancellationToken = default(CancellationToken))
        {
        }
        public AuthorizationDbContext(
        DbContextOptions<AuthorizationDbContext> options,
        IServiceProvider serviceProvider)
        : base(options, serviceProvider)
        {
        }
        public AuthorizationDbContext(DbContextOptions<AuthorizationDbContext> options)
       : base(options
             , new ServiceCollection().BuildServiceProvider()
             )
        {
        }

        public DbSet<Resource> Resources { get; set; } = null!;
        public DbSet<Permission> Permissions { get; set; } = null!;
        public DbSet<PermissionRule> PermissionRules { get; set; } = null!;
        //public DbSet<JoinDetail> JoinDetails { get; set; } = null!;
        public DbSet<Scope> Scopes { get; set; } = null!;
        public DbSet<OutboxMessage> OutboxMessages { get; set; } = null!;
        public DbSet<PermissionAssignee> PermissionAssignees { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.HasDefaultSchema("authorization");

            modelBuilder.ApplyConfiguration(new OutboxMessageConfiguration("authorization"));
            modelBuilder.ApplyConfiguration(new ResourceConfiguration());
            modelBuilder.ApplyConfiguration(new PermissionConfiguration());
            modelBuilder.ApplyPermissionCodeSequence();
            modelBuilder.ApplyConfiguration(new PermissionRuleConfiguration());
            modelBuilder.ApplyConfiguration(new PermissionAssigneeConfiguration());
            //modelBuilder.ApplyConfiguration(new JoinDetailConfiguration());
            modelBuilder.ApplyConfiguration(new ScopeConfiguration());

            // ─── Sequence برای Permission.Code ───
            modelBuilder.HasSequence<long>("PermissionCodeSequence", "authorization")
                .StartsAt(1)
                .IncrementsBy(1)
                .HasMin(1)
                .HasMax(long.MaxValue)
                .IsCyclic(false);
        }
    }

}
