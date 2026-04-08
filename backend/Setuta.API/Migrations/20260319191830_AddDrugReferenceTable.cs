using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Setuta.API.Migrations
{
    /// <inheritdoc />
    public partial class AddDrugReferenceTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "DrugReferences",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Name = table.Column<string>(type: "text", nullable: false),
                    NameNormalized = table.Column<string>(type: "text", nullable: false),
                    Inn = table.Column<string>(type: "text", nullable: false),
                    InnLat = table.Column<string>(type: "text", nullable: false),
                    Manufacturer = table.Column<string>(type: "text", nullable: false),
                    Composition = table.Column<string>(type: "text", nullable: false),
                    Indications = table.Column<string>(type: "text", nullable: false),
                    Contraindications = table.Column<string>(type: "text", nullable: false),
                    Usage = table.Column<string>(type: "text", nullable: false),
                    SideEffects = table.Column<string>(type: "text", nullable: false),
                    Interactions = table.Column<string>(type: "text", nullable: false),
                    Overdose = table.Column<string>(type: "text", nullable: false),
                    Storage = table.Column<string>(type: "text", nullable: false),
                    Dispensing = table.Column<string>(type: "text", nullable: false),
                    SourceUrl = table.Column<string>(type: "text", nullable: false),
                    ActiveSubstancesJson = table.Column<string>(type: "text", nullable: false),
                    InteractionEntriesJson = table.Column<string>(type: "text", nullable: false),
                    ContraindicationKeywords = table.Column<List<string>>(type: "text[]", nullable: false),
                    SideEffectKeywords = table.Column<List<string>>(type: "text[]", nullable: false),
                    OverdoseKeywords = table.Column<List<string>>(type: "text[]", nullable: false),
                    ScrapedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DrugReferences", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_DrugReferences_Inn",
                table: "DrugReferences",
                column: "Inn");

            migrationBuilder.CreateIndex(
                name: "IX_DrugReferences_NameNormalized",
                table: "DrugReferences",
                column: "NameNormalized");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "DrugReferences");
        }
    }
}
