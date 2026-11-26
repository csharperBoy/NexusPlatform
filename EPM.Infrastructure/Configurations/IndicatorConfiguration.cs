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
    public class IndicatorConfiguration : BaseConfiguration<Indicator>
    {
        public override void Configure(EntityTypeBuilder<Indicator> entity)
        {
            base.Configure(entity);
            entity.ToTable("Indicator", "epm");

          
            entity.HasIndex(e => e.Period, "IX_Indicator_Period");

            entity.HasIndex(e => e.Type, "IX_Indicator_Type");

            entity.HasIndex(e => e.Code, "UNQ_Code").IsUnique();

            entity.Property(e => e.Code)
                .HasMaxLength(500)
                .IsUnicode(false);
           
        }
    }
}
