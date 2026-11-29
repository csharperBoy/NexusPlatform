using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EPM.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Edit_3_Epm : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FlgLogicalDelete",
                schema: "epm",
                table: "MapItem");

            migrationBuilder.DropColumn(
                name: "SystemInfo",
                schema: "epm",
                table: "MapItem");

            migrationBuilder.RenameColumn(
                name: "FkIndicatorID",
                schema: "epm",
                table: "MapItem",
                newName: "FkIndicatorId");

            migrationBuilder.RenameColumn(
                name: "FkIndicatorCategoryID",
                schema: "epm",
                table: "MapItem",
                newName: "FkIndicatorCategoryId");

            migrationBuilder.RenameColumn(
                name: "FkCategoryID",
                schema: "epm",
                table: "MapItem",
                newName: "FkCategoryId");

            migrationBuilder.RenameIndex(
                name: "IX_MapItem_FkIndicatorID",
                schema: "epm",
                table: "MapItem",
                newName: "IX_MapItem_FkIndicatorId");

            migrationBuilder.RenameIndex(
                name: "IX_MapItem_FkIndicatorCategoryID",
                schema: "epm",
                table: "MapItem",
                newName: "IX_MapItem_FkIndicatorCategoryId");

            migrationBuilder.RenameIndex(
                name: "IX_MapItem_FkCategoryID",
                schema: "epm",
                table: "MapItem",
                newName: "IX_MapItem_FkCategoryId");

            migrationBuilder.AddColumn<bool>(
                name: "IsRemove",
                schema: "epm",
                table: "MapItem",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateIndex(
                name: "IX_MapItem_IsRemove",
                schema: "epm",
                table: "MapItem",
                column: "IsRemove");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_MapItem_IsRemove",
                schema: "epm",
                table: "MapItem");

            migrationBuilder.DropColumn(
                name: "IsRemove",
                schema: "epm",
                table: "MapItem");

            migrationBuilder.RenameColumn(
                name: "FkIndicatorId",
                schema: "epm",
                table: "MapItem",
                newName: "FkIndicatorID");

            migrationBuilder.RenameColumn(
                name: "FkIndicatorCategoryId",
                schema: "epm",
                table: "MapItem",
                newName: "FkIndicatorCategoryID");

            migrationBuilder.RenameColumn(
                name: "FkCategoryId",
                schema: "epm",
                table: "MapItem",
                newName: "FkCategoryID");

            migrationBuilder.RenameIndex(
                name: "IX_MapItem_FkIndicatorId",
                schema: "epm",
                table: "MapItem",
                newName: "IX_MapItem_FkIndicatorID");

            migrationBuilder.RenameIndex(
                name: "IX_MapItem_FkIndicatorCategoryId",
                schema: "epm",
                table: "MapItem",
                newName: "IX_MapItem_FkIndicatorCategoryID");

            migrationBuilder.RenameIndex(
                name: "IX_MapItem_FkCategoryId",
                schema: "epm",
                table: "MapItem",
                newName: "IX_MapItem_FkCategoryID");

            migrationBuilder.AddColumn<bool>(
                name: "FlgLogicalDelete",
                schema: "epm",
                table: "MapItem",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "SystemInfo",
                schema: "epm",
                table: "MapItem",
                type: "nvarchar(max)",
                nullable: true);
        }
    }
}
