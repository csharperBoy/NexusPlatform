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
    public class CategoryConfiguration : BaseConfiguration<Category>
    {
        public override void Configure(EntityTypeBuilder<Category> entity)
        {
            base.Configure(entity);
            entity.ToTable("Category", "epm");

            entity.HasIndex(e => e.Type, "IX_Category_Type");

            entity.HasIndex(e => new { e.Code, e.Type }, "UNQ_Category_Code_Type").IsUnique();
            entity.Property(e => e.Code)
                .HasMaxLength(100)
                .IsUnicode(false)
                .IsFixedLength();

            entity.Property(e => e.Title).HasMaxLength(1500);

        }
    }
}