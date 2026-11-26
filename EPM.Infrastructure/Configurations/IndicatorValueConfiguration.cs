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
    public class IndicatorValueConfiguration : BaseConfiguration<IndicatorValue>
    {
        public override void Configure(EntityTypeBuilder<IndicatorValue> entity)
        {
            base.Configure(entity);
            entity.ToTable("IndicatorValue", "epm");

            entity.HasIndex(e => new { e.FkIndicatorId, e.DateTime, e.Type, e.ShiftTitle }, "IX_IndicatorValue").IsUnique();

            entity.HasIndex(e => e.ShiftTitle, "IX_IndicatorValue_Shift");

            entity.HasIndex(e => e.Type, "IX_IndicatorValue_Type");

            entity.HasIndex(e => new { e.FkIndicatorId, e.DateTime }, "idx_indicatorvalue_FkIndicatorID_DateTime_FlgLogicalDelete");

            entity.HasIndex(e => e.ShiftTitle, "idx_indicatorvalue_ShiftTitle");

            entity.HasIndex(e => e.Type, "idx_indicatorvalue_Type");

            entity.Property(e => e.FkIndicatorId).HasColumnName("FkIndicatorID");
            entity.Property(e => e.ShiftTitle).HasColumnName("ShiftTitle");
            entity.Property(e => e.Type).HasColumnName("Type");
            entity.Property(e => e.Value).HasColumnType("decimal(24, 6)");
            entity.Property(e => e.ValueCumulative).HasColumnType("decimal(24, 6)");

            entity.HasOne(d => d.FkIndicator).WithMany(p => p.IndicatorValues)
                .HasForeignKey(d => d.FkIndicatorId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_IndicatorValue_Indicator");

        }
    }
}

