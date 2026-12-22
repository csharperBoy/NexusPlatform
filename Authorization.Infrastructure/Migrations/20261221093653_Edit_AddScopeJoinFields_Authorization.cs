using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Authorization.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Edit_AddScopeJoinFields_Authorization : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "JoinEntity",
                schema: "authorization",
                table: "Scopes",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "JoinForeignKey",
                schema: "authorization",
                table: "Scopes",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "JoinLocalKey",
                schema: "authorization",
                table: "Scopes",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "JoinEntity",
                schema: "authorization",
                table: "Scopes");

            migrationBuilder.DropColumn(
                name: "JoinForeignKey",
                schema: "authorization",
                table: "Scopes");

            migrationBuilder.DropColumn(
                name: "JoinLocalKey",
                schema: "authorization",
                table: "Scopes");
        }
    }
}
