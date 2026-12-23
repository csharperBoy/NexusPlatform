using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Authorization.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Edit_AddPermissionCode_Authorization : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateSequence(
                name: "PermissionCodeSequence",
                schema: "authorization",
                minValue: 1L,
                maxValue: 9223372036854775807L);

            migrationBuilder.AddColumn<string>(
                name: "Code",
                schema: "authorization",
                table: "Permissions",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Permission_Code",
                schema: "authorization",
                table: "Permissions",
                column: "Code",
                unique: true,
                filter: "[Code] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Permission_Code",
                schema: "authorization",
                table: "Permissions");

            migrationBuilder.DropColumn(
                name: "Code",
                schema: "authorization",
                table: "Permissions");

            migrationBuilder.DropSequence(
                name: "PermissionCodeSequence",
                schema: "authorization");
        }
    }
}
