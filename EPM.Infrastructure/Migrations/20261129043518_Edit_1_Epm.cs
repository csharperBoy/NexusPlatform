using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EPM.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Edit_1_Epm : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "UNQ_Category_Code_Type",
                schema: "epm",
                table: "Category",
                columns: new[] { "Code", "Type" },
                unique: true,
                filter: "[Code] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "UNQ_Category_Code_Type",
                schema: "epm",
                table: "Category");
        }
    }
}
