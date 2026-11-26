using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EPM.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Initial_Epm : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "epm");

            migrationBuilder.CreateTable(
                name: "Category",
                schema: "epm",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    CreatedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    ModifiedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ModifiedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    IsRemove = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    ParentId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    Type = table.Column<int>(type: "int", nullable: false),
                    Code = table.Column<string>(type: "char(100)", unicode: false, fixedLength: true, maxLength: 100, nullable: true),
                    Title = table.Column<string>(type: "nvarchar(1500)", maxLength: 1500, nullable: true),
                    OrderNum = table.Column<byte>(type: "tinyint", nullable: true),
                    Description = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Category", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Category_Category_ParentId",
                        column: x => x.ParentId,
                        principalSchema: "epm",
                        principalTable: "Category",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "Indicator",
                schema: "epm",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    CreatedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    ModifiedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ModifiedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    IsRemove = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    EffectiveFrom = table.Column<DateTime>(type: "datetime2", nullable: true),
                    EffectiveTo = table.Column<DateTime>(type: "datetime2", nullable: true),
                    IsCurrent = table.Column<bool>(type: "bit", nullable: false),
                    Code = table.Column<string>(type: "varchar(500)", unicode: false, maxLength: 500, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Type = table.Column<int>(type: "int", nullable: false),
                    Manuality = table.Column<int>(type: "int", nullable: false),
                    Period = table.Column<int>(type: "int", nullable: false),
                    Measure = table.Column<int>(type: "int", nullable: false),
                    Desirability = table.Column<int>(type: "int", nullable: false),
                    LkpForm = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Formula = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Description = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Indicator", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "OutboxMessages",
                schema: "epm",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TypeName = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                    AssemblyQualifiedName = table.Column<string>(type: "nvarchar(1024)", maxLength: 1024, nullable: false),
                    Content = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    OccurredOnUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ProcessedOnUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ErrorMessage = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    ErrorStackTrace = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    Status = table.Column<int>(type: "int", nullable: false),
                    RetryCount = table.Column<int>(type: "int", nullable: false),
                    EventVersion = table.Column<int>(type: "int", nullable: false),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OutboxMessages", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ClaimUserOnIndicator",
                schema: "epm",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    CreatedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    ModifiedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ModifiedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    IsRemove = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    ClaimLevel = table.Column<int>(type: "int", nullable: false),
                    FkUserId = table.Column<int>(type: "int", nullable: false),
                    FkIndicatorId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    Description = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClaimUserOnIndicator", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ClaimUserOnIndicator_Indicator",
                        column: x => x.FkIndicatorId,
                        principalSchema: "epm",
                        principalTable: "Indicator",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "IndicatorCategory",
                schema: "epm",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    CreatedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    ModifiedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ModifiedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    IsRemove = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    FkIndicatorID = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    FkCategoryID = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Description = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_IndicatorCategory", x => x.Id);
                    table.ForeignKey(
                        name: "FK_IndicatorCategory_Category",
                        column: x => x.FkCategoryID,
                        principalSchema: "epm",
                        principalTable: "Category",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_IndicatorCategory_Indicator",
                        column: x => x.FkIndicatorID,
                        principalSchema: "epm",
                        principalTable: "Indicator",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "IndicatorValue",
                schema: "epm",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    CreatedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    ModifiedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ModifiedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    IsRemove = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    FkIndicatorID = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Type = table.Column<int>(type: "int", nullable: false),
                    LkpShift = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    DateTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Value = table.Column<decimal>(type: "decimal(24,6)", nullable: false),
                    ValueCumulative = table.Column<decimal>(type: "decimal(24,6)", nullable: false),
                    Description = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_IndicatorValue", x => x.Id);
                    table.ForeignKey(
                        name: "FK_IndicatorValue_Indicator",
                        column: x => x.FkIndicatorID,
                        principalSchema: "epm",
                        principalTable: "Indicator",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "MapItem",
                schema: "epm",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    CreatedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    ModifiedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ModifiedBy = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    FkIndicatorID = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    FkCategoryID = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    FkIndicatorCategoryID = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    DateTimeFrom = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DateTimeTo = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Weight = table.Column<decimal>(type: "decimal(18,6)", nullable: true),
                    LowBound = table.Column<decimal>(type: "decimal(18,6)", nullable: true),
                    HighBound = table.Column<decimal>(type: "decimal(18,6)", nullable: true),
                    Description = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    SystemInfo = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FlgLogicalDelete = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MapItem", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MapItems_Category",
                        column: x => x.FkCategoryID,
                        principalSchema: "epm",
                        principalTable: "Category",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_MapItems_Indicator",
                        column: x => x.FkIndicatorID,
                        principalSchema: "epm",
                        principalTable: "Indicator",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_MapItems_IndicatorCategory",
                        column: x => x.FkIndicatorCategoryID,
                        principalSchema: "epm",
                        principalTable: "IndicatorCategory",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_Category_CreatedAt",
                schema: "epm",
                table: "Category",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_Category_CreatedBy",
                schema: "epm",
                table: "Category",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Category_Id",
                schema: "epm",
                table: "Category",
                column: "Id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Category_IsRemove",
                schema: "epm",
                table: "Category",
                column: "IsRemove");

            migrationBuilder.CreateIndex(
                name: "IX_Category_ModifiedAt",
                schema: "epm",
                table: "Category",
                column: "ModifiedAt");

            migrationBuilder.CreateIndex(
                name: "IX_Category_ModifiedBy",
                schema: "epm",
                table: "Category",
                column: "ModifiedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Category_ParentId",
                schema: "epm",
                table: "Category",
                column: "ParentId");

            migrationBuilder.CreateIndex(
                name: "IX_Category_Type",
                schema: "epm",
                table: "Category",
                column: "Type");

            migrationBuilder.CreateIndex(
                name: "IX_ClaimUserOnIndicator_ClaimLevel",
                schema: "epm",
                table: "ClaimUserOnIndicator",
                column: "ClaimLevel");

            migrationBuilder.CreateIndex(
                name: "IX_ClaimUserOnIndicator_CreatedAt",
                schema: "epm",
                table: "ClaimUserOnIndicator",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_ClaimUserOnIndicator_CreatedBy",
                schema: "epm",
                table: "ClaimUserOnIndicator",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_ClaimUserOnIndicator_FkUserID",
                schema: "epm",
                table: "ClaimUserOnIndicator",
                column: "FkUserId");

            migrationBuilder.CreateIndex(
                name: "IX_ClaimUserOnIndicator_Id",
                schema: "epm",
                table: "ClaimUserOnIndicator",
                column: "Id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ClaimUserOnIndicator_IsRemove",
                schema: "epm",
                table: "ClaimUserOnIndicator",
                column: "IsRemove");

            migrationBuilder.CreateIndex(
                name: "IX_ClaimUserOnIndicator_ModifiedAt",
                schema: "epm",
                table: "ClaimUserOnIndicator",
                column: "ModifiedAt");

            migrationBuilder.CreateIndex(
                name: "IX_ClaimUserOnIndicator_ModifiedBy",
                schema: "epm",
                table: "ClaimUserOnIndicator",
                column: "ModifiedBy");

            migrationBuilder.CreateIndex(
                name: "UNQ_ClaimUserIndicator",
                schema: "epm",
                table: "ClaimUserOnIndicator",
                columns: new[] { "FkIndicatorId", "ClaimLevel", "FkUserId" },
                unique: true,
                filter: "[FkIndicatorId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Indicator_CreatedAt",
                schema: "epm",
                table: "Indicator",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_Indicator_CreatedBy",
                schema: "epm",
                table: "Indicator",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Indicator_Id",
                schema: "epm",
                table: "Indicator",
                column: "Id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Indicator_IsRemove",
                schema: "epm",
                table: "Indicator",
                column: "IsRemove");

            migrationBuilder.CreateIndex(
                name: "IX_Indicator_ModifiedAt",
                schema: "epm",
                table: "Indicator",
                column: "ModifiedAt");

            migrationBuilder.CreateIndex(
                name: "IX_Indicator_ModifiedBy",
                schema: "epm",
                table: "Indicator",
                column: "ModifiedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Indicator_Period",
                schema: "epm",
                table: "Indicator",
                column: "Period");

            migrationBuilder.CreateIndex(
                name: "IX_Indicator_Type",
                schema: "epm",
                table: "Indicator",
                column: "Type");

            migrationBuilder.CreateIndex(
                name: "UNQ_Code",
                schema: "epm",
                table: "Indicator",
                column: "Code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorCategory_CreatedAt",
                schema: "epm",
                table: "IndicatorCategory",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorCategory_CreatedBy",
                schema: "epm",
                table: "IndicatorCategory",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorCategory_FkCategoryID",
                schema: "epm",
                table: "IndicatorCategory",
                column: "FkCategoryID");

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorCategory_FkIndicatorID",
                schema: "epm",
                table: "IndicatorCategory",
                column: "FkIndicatorID");

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorCategory_Id",
                schema: "epm",
                table: "IndicatorCategory",
                column: "Id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorCategory_IsRemove",
                schema: "epm",
                table: "IndicatorCategory",
                column: "IsRemove");

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorCategory_ModifiedAt",
                schema: "epm",
                table: "IndicatorCategory",
                column: "ModifiedAt");

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorCategory_ModifiedBy",
                schema: "epm",
                table: "IndicatorCategory",
                column: "ModifiedBy");

            migrationBuilder.CreateIndex(
                name: "idx_indicatorvalue_FkIndicatorID_DateTime_FlgLogicalDelete",
                schema: "epm",
                table: "IndicatorValue",
                columns: new[] { "FkIndicatorID", "DateTime" });

            migrationBuilder.CreateIndex(
                name: "idx_indicatorvalue_LkpShift",
                schema: "epm",
                table: "IndicatorValue",
                column: "LkpShift");

            migrationBuilder.CreateIndex(
                name: "idx_indicatorvalue_Type",
                schema: "epm",
                table: "IndicatorValue",
                column: "Type");

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorValue",
                schema: "epm",
                table: "IndicatorValue",
                columns: new[] { "FkIndicatorID", "DateTime", "Type", "LkpShift" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorValue_CreatedAt",
                schema: "epm",
                table: "IndicatorValue",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorValue_CreatedBy",
                schema: "epm",
                table: "IndicatorValue",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorValue_Id",
                schema: "epm",
                table: "IndicatorValue",
                column: "Id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorValue_IsRemove",
                schema: "epm",
                table: "IndicatorValue",
                column: "IsRemove");

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorValue_ModifiedAt",
                schema: "epm",
                table: "IndicatorValue",
                column: "ModifiedAt");

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorValue_ModifiedBy",
                schema: "epm",
                table: "IndicatorValue",
                column: "ModifiedBy");

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorValue_Shift",
                schema: "epm",
                table: "IndicatorValue",
                column: "LkpShift");

            migrationBuilder.CreateIndex(
                name: "IX_IndicatorValue_Type",
                schema: "epm",
                table: "IndicatorValue",
                column: "Type");

            migrationBuilder.CreateIndex(
                name: "IX_MapItem_CreatedAt",
                schema: "epm",
                table: "MapItem",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_MapItem_CreatedBy",
                schema: "epm",
                table: "MapItem",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_MapItem_FkCategoryID",
                schema: "epm",
                table: "MapItem",
                column: "FkCategoryID");

            migrationBuilder.CreateIndex(
                name: "IX_MapItem_FkIndicatorCategoryID",
                schema: "epm",
                table: "MapItem",
                column: "FkIndicatorCategoryID");

            migrationBuilder.CreateIndex(
                name: "IX_MapItem_FkIndicatorID",
                schema: "epm",
                table: "MapItem",
                column: "FkIndicatorID");

            migrationBuilder.CreateIndex(
                name: "IX_MapItem_Id",
                schema: "epm",
                table: "MapItem",
                column: "Id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_MapItem_ModifiedAt",
                schema: "epm",
                table: "MapItem",
                column: "ModifiedAt");

            migrationBuilder.CreateIndex(
                name: "IX_MapItem_ModifiedBy",
                schema: "epm",
                table: "MapItem",
                column: "ModifiedBy");

            migrationBuilder.CreateIndex(
                name: "IX_OutboxMessages_ProcessedOnUtc",
                schema: "epm",
                table: "OutboxMessages",
                column: "ProcessedOnUtc");

            migrationBuilder.CreateIndex(
                name: "IX_OutboxMessages_Status_OccurredOnUtc",
                schema: "epm",
                table: "OutboxMessages",
                columns: new[] { "Status", "OccurredOnUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_OutboxMessages_TypeName",
                schema: "epm",
                table: "OutboxMessages",
                column: "TypeName");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClaimUserOnIndicator",
                schema: "epm");

            migrationBuilder.DropTable(
                name: "IndicatorValue",
                schema: "epm");

            migrationBuilder.DropTable(
                name: "MapItem",
                schema: "epm");

            migrationBuilder.DropTable(
                name: "OutboxMessages",
                schema: "epm");

            migrationBuilder.DropTable(
                name: "IndicatorCategory",
                schema: "epm");

            migrationBuilder.DropTable(
                name: "Category",
                schema: "epm");

            migrationBuilder.DropTable(
                name: "Indicator",
                schema: "epm");
        }
    }
}
