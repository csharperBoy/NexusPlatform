using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EPM.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Edit_4_Epm : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "OwnerOrganizationUnitId",
                schema: "epm",
                table: "Indicator",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "OwnerPersonId",
                schema: "epm",
                table: "Indicator",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "OwnerPositionId",
                schema: "epm",
                table: "Indicator",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "OwnerUserId",
                schema: "epm",
                table: "Indicator",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Indicator_OwnerOrgUnit",
                schema: "epm",
                table: "Indicator",
                column: "OwnerOrganizationUnitId");

            migrationBuilder.CreateIndex(
                name: "IX_Indicator_OwnerPerson",
                schema: "epm",
                table: "Indicator",
                column: "OwnerPersonId");

            migrationBuilder.CreateIndex(
                name: "IX_Indicator_ScopedLookup",
                schema: "epm",
                table: "Indicator",
                columns: new[] { "OwnerOrganizationUnitId", "OwnerPersonId" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Indicator_OwnerOrgUnit",
                schema: "epm",
                table: "Indicator");

            migrationBuilder.DropIndex(
                name: "IX_Indicator_OwnerPerson",
                schema: "epm",
                table: "Indicator");

            migrationBuilder.DropIndex(
                name: "IX_Indicator_ScopedLookup",
                schema: "epm",
                table: "Indicator");

            migrationBuilder.DropColumn(
                name: "OwnerOrganizationUnitId",
                schema: "epm",
                table: "Indicator");

            migrationBuilder.DropColumn(
                name: "OwnerPersonId",
                schema: "epm",
                table: "Indicator");

            migrationBuilder.DropColumn(
                name: "OwnerPositionId",
                schema: "epm",
                table: "Indicator");

            migrationBuilder.DropColumn(
                name: "OwnerUserId",
                schema: "epm",
                table: "Indicator");
        }
    }
}
