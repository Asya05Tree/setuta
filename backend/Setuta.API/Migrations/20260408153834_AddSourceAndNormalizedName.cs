using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Setuta.API.Migrations
{
    /// <inheritdoc />
    public partial class AddSourceAndNormalizedName : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "NormalizedName",
                table: "Drugs",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<List<string>>(
                name: "Sources",
                table: "Drugs",
                type: "text[]",
                nullable: false,
                defaultValueSql: "'{}'::text[]");

            migrationBuilder.AddColumn<string>(
                name: "Source",
                table: "DrugReferences",
                type: "text",
                nullable: false,
                defaultValue: "");

            // ── Backfill ──────────────────────────────────────────────────────
            // For existing rows, derive NormalizedName / Source / Sources from
            // the legacy SourceUrl marker. This is a rough SQL-side normalization
            // (lowercase + strip trademark marks + collapse whitespace) — it's
            // good enough to keep the index queryable; the runtime NameNormalizer
            // remains the authority going forward and will overwrite these
            // values when sources are re-imported.

            // 1. Drugs.NormalizedName
            migrationBuilder.Sql(@"
                UPDATE ""Drugs""
                SET ""NormalizedName"" = TRIM(REGEXP_REPLACE(
                    REGEXP_REPLACE(LOWER(""Name""), '[®™©℠]', '', 'g'),
                    '\s+', ' ', 'g'
                ))
                WHERE ""NormalizedName"" = '' OR ""NormalizedName"" IS NULL;
            ");

            // 2. Drugs.Sources from legacy SourceUrl
            migrationBuilder.Sql(@"
                UPDATE ""Drugs"" SET ""Sources"" = ARRAY['drlz']::text[]
                  WHERE ""SourceUrl"" = 'drlz-registry';
                UPDATE ""Drugs"" SET ""Sources"" = ARRAY['compendium']::text[]
                  WHERE ""SourceUrl"" LIKE '%compendium%';
                UPDATE ""Drugs"" SET ""Sources"" = ARRAY['tabletki']::text[]
                  WHERE ""SourceUrl"" LIKE '%tabletki%';
                UPDATE ""Drugs"" SET ""Sources"" = ARRAY['manual']::text[]
                  WHERE ""SourceUrl"" = 'manual';
                UPDATE ""Drugs"" SET ""Sources"" = ARRAY['drlz']::text[]
                  WHERE ""Sources"" = '{}'::text[];
            ");

            // 3. DrugReferences.Source from legacy SourceUrl
            migrationBuilder.Sql(@"
                UPDATE ""DrugReferences"" SET ""Source"" = 'drlz'
                  WHERE ""SourceUrl"" = 'drlz-registry';
                UPDATE ""DrugReferences"" SET ""Source"" = 'compendium'
                  WHERE ""SourceUrl"" LIKE '%compendium%';
                UPDATE ""DrugReferences"" SET ""Source"" = 'tabletki'
                  WHERE ""SourceUrl"" LIKE '%tabletki%';
                UPDATE ""DrugReferences"" SET ""Source"" = 'drlz'
                  WHERE ""Source"" = '';
            ");

            // 4. DrugReferences.NameNormalized (was just plain lowercase before)
            migrationBuilder.Sql(@"
                UPDATE ""DrugReferences""
                SET ""NameNormalized"" = TRIM(REGEXP_REPLACE(
                    REGEXP_REPLACE(LOWER(""Name""), '[®™©℠]', '', 'g'),
                    '\s+', ' ', 'g'
                ));
            ");

            migrationBuilder.CreateIndex(
                name: "IX_Drugs_NormalizedName",
                table: "Drugs",
                column: "NormalizedName");

            migrationBuilder.CreateIndex(
                name: "IX_DrugReferences_Source",
                table: "DrugReferences",
                column: "Source");

            migrationBuilder.CreateIndex(
                name: "IX_DrugReferences_Source_NameNormalized",
                table: "DrugReferences",
                columns: new[] { "Source", "NameNormalized" });

            migrationBuilder.CreateIndex(
                name: "IX_DrugReferences_Source_SourceUrl",
                table: "DrugReferences",
                columns: new[] { "Source", "SourceUrl" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Drugs_NormalizedName",
                table: "Drugs");

            migrationBuilder.DropIndex(
                name: "IX_DrugReferences_Source",
                table: "DrugReferences");

            migrationBuilder.DropIndex(
                name: "IX_DrugReferences_Source_NameNormalized",
                table: "DrugReferences");

            migrationBuilder.DropIndex(
                name: "IX_DrugReferences_Source_SourceUrl",
                table: "DrugReferences");

            migrationBuilder.DropColumn(
                name: "NormalizedName",
                table: "Drugs");

            migrationBuilder.DropColumn(
                name: "Sources",
                table: "Drugs");

            migrationBuilder.DropColumn(
                name: "Source",
                table: "DrugReferences");
        }
    }
}
