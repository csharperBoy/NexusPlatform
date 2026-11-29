using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EPM.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Edit_2_Epm : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<int>(
                name: "OrderNum",
                schema: "epm",
                table: "Category",
                type: "int",
                nullable: true,
                oldClrType: typeof(byte),
                oldType: "tinyint",
                oldNullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<byte>(
                name: "OrderNum",
                schema: "epm",
                table: "Category",
                type: "tinyint",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);
        }
    }
}
