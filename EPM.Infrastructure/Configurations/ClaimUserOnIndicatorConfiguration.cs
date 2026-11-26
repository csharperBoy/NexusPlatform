using Core.Infrastructure.Database.Configurations;
using EPM.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace EPM.Infrastructure.Configurations
{
    public class ClaimUserOnIndicatorConfiguration : BaseConfiguration<ClaimUserOnIndicator>
    {
        public override void Configure(EntityTypeBuilder<ClaimUserOnIndicator> entity)
        {
            base.Configure(entity);
            entity.ToTable("ClaimUserOnIndicator", "epm");


            entity.HasIndex(e => e.ClaimLevel, "IX_ClaimUserOnIndicator_ClaimLevel");

            entity.HasIndex(e => e.FkUserId, "IX_ClaimUserOnIndicator_FkUserID");

            entity.HasIndex(e => new { e.FkIndicatorId, e.ClaimLevel, e.FkUserId }, "UNQ_ClaimUserIndicator").IsUnique();


            entity.HasOne(d => d.FkIndicator).WithMany(p => p.ClaimUserOnIndicators)
                .HasForeignKey(d => d.FkIndicatorId)
                .HasConstraintName("FK_ClaimUserOnIndicator_Indicator");


        }
    }
}


