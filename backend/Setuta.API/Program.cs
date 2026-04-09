using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;
using Setuta.API.Models;
using Setuta.API.Services;

var builder = WebApplication.CreateBuilder(args);

// Database
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// Services
builder.Services.AddHttpClient<CompendiumScraper>();
builder.Services.AddHttpClient<CompendiumCrawler>();
builder.Services.AddHttpClient<TabletkiScraper>();
builder.Services.AddHttpClient<DrlzImporter>();
builder.Services.AddScoped<DrugService>();
builder.Services.AddScoped<DrugSeeder>();
builder.Services.AddSingleton<DrugImportService>();
builder.Services.AddScoped<LinkImportService>();
builder.Services.AddScoped<DrugFileExporter>();
builder.Services.AddHostedService<DailyEnrichmentService>();

// CORS for frontend
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:3000")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

builder.Services.AddOpenApi();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Apply migrations and seed data
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.MigrateAsync();

    var seeder = scope.ServiceProvider.GetRequiredService<DrugSeeder>();
    await seeder.SeedAsync();
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("Frontend");
app.UseHttpsRedirection();

// ========== Drug API Endpoints ==========

var drugs = app.MapGroup("/api/drugs").WithTags("Drugs");

// Search drugs (main DB → reference DB, no HTTP)
drugs.MapGet("/search", async (string q, DrugService service) =>
{
    var results = await service.SearchAsync(q);
    return Results.Ok(results);
})
.WithName("SearchDrugs")
.WithDescription("Search drugs by name, INN, or synonyms. Checks main DB first, then reference DB.");

// Get drug details by ID
drugs.MapGet("/{id:int}", async (int id, DrugService service) =>
{
    var drug = await service.GetByIdAsync(id);
    return drug is null ? Results.NotFound() : Results.Ok(drug);
})
.WithName("GetDrug");

// Get multiple drugs by IDs (for batch loading)
drugs.MapPost("/batch", async (List<int> ids, DrugService service) =>
{
    var results = await service.GetMultipleAsync(ids);
    return Results.Ok(results);
})
.WithName("GetDrugsBatch");

// Scrape a specific drug and save it as a per-source reference (auto-detects source by URL)
drugs.MapPost("/scrape", async (ScrapeRequest request, CompendiumScraper compendiumScraper, TabletkiScraper tabletkiScraper, AppDbContext db) =>
{
    string source;
    string canonicalUrl;
    Drug? drug;

    if (request.Url.Contains("tabletki.ua", StringComparison.OrdinalIgnoreCase))
    {
        source = "tabletki";
        canonicalUrl = request.Url;
        drug = await tabletkiScraper.ScrapeInstructionAsync(request.Url);
    }
    else
    {
        source = "compendium";
        canonicalUrl = CompendiumCrawler.NormalizeDecUrl(request.Url);
        drug = await compendiumScraper.ScrapeInstructionAsync(canonicalUrl);
    }

    if (drug is null)
        return Results.BadRequest("Failed to scrape drug");

    var key = NameNormalizer.Normalize(drug.Name);
    if (string.IsNullOrEmpty(key))
        return Results.BadRequest("Не вдалося нормалізувати назву");

    var existing = await db.DrugReferences.FirstOrDefaultAsync(
        r => r.Source == source && (r.SourceUrl == canonicalUrl || r.NameNormalized == key));
    if (existing != null)
        return Results.Ok(new { existing.Id, existing.Name, message = $"Вже існує в {source}" });

    var refEntry = DrugReference.FromScrapedDrug(drug, source, key, canonicalUrl);
    db.DrugReferences.Add(refEntry);
    await db.SaveChangesAsync();
    return Results.Ok(new { refEntry.Id, refEntry.Name, source, message = "Додано" });
})
.WithName("ScrapeDrug");

// Get DB stats
drugs.MapGet("/stats", async (AppDbContext db) =>
{
    var count = await db.Drugs.CountAsync();
    return Results.Ok(new { totalDrugs = count });
})
.WithName("DrugStats");

// ========== Recommended Kit Endpoints ==========

var kit = app.MapGroup("/api/recommended-kit").WithTags("Recommended Kit");

kit.MapGet("/", async (AppDbContext db) =>
{
    var items = await db.RecommendedKitItems.ToListAsync();
    return Results.Ok(items);
})
.WithName("GetRecommendedKit");

// ========== Drug Import Endpoints ==========

var import = app.MapGroup("/api/drugs/import").WithTags("Drug Import");

// Start full import from all sources (DRLZ → Compendium → Tabletki)
import.MapPost("/full", (DrugImportService importService) =>
{
    var importId = importService.StartFullImport();
    if (importId == "already-running")
        return Results.Conflict(new { error = "Імпорт вже виконується" });
    return Results.Ok(new { importId, message = "Повний імпорт запущено" });
})
.WithName("StartFullImport")
.WithDescription("Start importing drugs from all sources: DRLZ, Compendium, Tabletki.ua");

// Start import from a single source
import.MapPost("/{source}", (string source, DrugImportService importService) =>
{
    var validSources = new[] { "compendium", "tabletki", "drlz" };
    if (!validSources.Contains(source))
        return Results.BadRequest(new { error = $"Невідоме джерело. Доступні: {string.Join(", ", validSources)}" });

    var importId = importService.StartSourceImport(source);
    if (importId == "already-running")
        return Results.Conflict(new { error = "Імпорт вже виконується" });
    return Results.Ok(new { importId, message = $"Імпорт з {source} запущено" });
})
.WithName("StartSourceImport");

// Get import progress
import.MapGet("/progress", (string? id, DrugImportService importService) =>
{
    var progress = importService.GetProgress(id);
    if (progress == null)
        return Results.Ok(new { status = "idle", message = "Немає активних імпортів" });
    return Results.Ok(progress);
})
.WithName("GetImportProgress");

// Get all import statuses
import.MapGet("/progress/all", (DrugImportService importService) =>
{
    return Results.Ok(importService.GetAllProgress());
})
.WithName("GetAllImportProgress");

// Cancel running import
import.MapPost("/cancel", (DrugImportService importService, string? id) =>
{
    var cancelled = importService.CancelImport(id ?? "");
    return cancelled
        ? Results.Ok(new { message = "Імпорт скасовано" })
        : Results.NotFound(new { error = "Немає активного імпорту для скасування" });
})
.WithName("CancelImport");

// ========== Link Import Endpoints ==========

// Import drugs from specific URLs (like those in links.txt)
import.MapPost("/links", async (LinkImportRequest request, LinkImportService linkService) =>
{
    if (request.Urls == null || request.Urls.Count == 0)
        return Results.BadRequest(new { error = "Потрібен список URL" });

    var result = await linkService.ImportFromUrlsAsync(request.Urls);
    return Results.Ok(result);
})
.WithName("ImportFromLinks")
.WithDescription("Import drugs from specific URLs (compendium, tabletki, drlz)");

// ========== Enrichment Stats ==========

drugs.MapGet("/enrichment-stats", async (AppDbContext db) =>
{
    var mainTotal = await db.Drugs.CountAsync();
    var mainWithData = await db.Drugs.CountAsync(d => d.Composition != "");
    var mainWithInteractions = await db.Drugs.CountAsync(d => d.Interactions != "");

    var refTotal = await db.DrugReferences.CountAsync();
    var refWithData = await db.DrugReferences.CountAsync(r => r.Composition != "");
    var refStale = await db.DrugReferences.CountAsync(r =>
        r.Composition != "" && r.UpdatedAt < DateTime.UtcNow.AddDays(-30));

    return Results.Ok(new
    {
        mainDb = new { total = mainTotal, withData = mainWithData, withInteractions = mainWithInteractions },
        referenceDb = new { total = refTotal, withData = refWithData, stale = refStale },
        enrichmentPercent = refTotal > 0 ? Math.Round((double)refWithData / refTotal * 100, 1) : 0
    });
})
.WithName("EnrichmentStats")
.WithDescription("Stats for main and reference drug databases");

// ========== Export to Files ==========

drugs.MapPost("/export", async (DrugFileExporter exporter) =>
{
    var result = await exporter.ExportAllAsync();
    return Results.Ok(new { message = "Експорт завершено", files = result });
})
.WithName("ExportDrugsToFiles")
.WithDescription("Export drugs to JSON files grouped by source (drlz, compendium, tabletki)");

drugs.MapPost("/export/{source}", async (string source, DrugFileExporter exporter) =>
{
    var validSources = new[] { "drlz", "compendium", "tabletki" };
    if (!validSources.Contains(source))
        return Results.BadRequest(new { error = $"Невідоме джерело. Доступні: {string.Join(", ", validSources)}" });

    var count = await exporter.ExportSourceAsync(source);
    return Results.Ok(new { message = $"Експортовано {count} ліків з {source}", source, count });
})
.WithName("ExportDrugsBySource");

// GET endpoints — open in browser to see/download the JSON
drugs.MapGet("/export/{source}", async (string source, DrugFileExporter exporter) =>
{
    var validSources = new[] { "drlz", "compendium", "tabletki" };
    if (!validSources.Contains(source))
        return Results.BadRequest(new { error = $"Невідоме джерело. Доступні: {string.Join(", ", validSources)}" });

    var json = await exporter.GetSourceJsonAsync(source);
    return Results.Text(json, "application/json; charset=utf-8");
})
.WithName("GetDrugsBySource")
.WithDescription("Get all drugs from a specific source as JSON (drlz, compendium, tabletki)");

// ========== Maintenance ==========

// Recomputes NameNormalized for every DrugReference using the current C# normalizer,
// and wipes the canonical Drugs cache so the next searches re-materialize cleanly.
// Run this after changing NameNormalizer logic — much faster than re-importing.
drugs.MapPost("/recompute-keys", async (AppDbContext db) =>
{
    var refs = await db.DrugReferences.ToListAsync();
    var changed = 0;
    foreach (var r in refs)
    {
        var newKey = NameNormalizer.Normalize(r.Name);
        if (newKey != r.NameNormalized)
        {
            r.NameNormalized = newKey;
            changed++;
        }
    }
    await db.SaveChangesAsync();

    // Wipe canonical Drugs cache that came from auto-materialization (Sources != ['manual']).
    // Manual entries are user-authored, keep them.
    var stale = await db.Drugs.Where(d => !d.Sources.Contains("manual")).ToListAsync();
    var wiped = stale.Count;
    db.Drugs.RemoveRange(stale);
    await db.SaveChangesAsync();

    return Results.Ok(new { recomputed = changed, totalRefs = refs.Count, drugsWiped = wiped });
})
.WithName("RecomputeNormalizedKeys")
.WithDescription("Recompute DrugReferences.NameNormalized with the current normalizer and clear stale Drug cache");

// ========== Manual Drug Input ==========

drugs.MapPost("/manual", async (ManualDrugRequest request, AppDbContext db) =>
{
    if (string.IsNullOrWhiteSpace(request.Name))
        return Results.BadRequest(new { error = "Назва обов'язкова" });

    var key = NameNormalizer.Normalize(request.Name);
    if (string.IsNullOrEmpty(key))
        return Results.BadRequest(new { error = "Не вдалося нормалізувати назву" });

    // A manual entry is considered canonical and is written directly to the main Drug table.
    // It is also tagged with Source="manual" so future merges respect it.
    var exists = await db.Drugs.AnyAsync(d => d.NormalizedName == key);
    if (exists)
        return Results.Conflict(new { error = $"Лікарський засіб '{request.Name}' вже існує" });

    var drug = new Setuta.API.Models.Drug
    {
        Name = request.Name,
        NormalizedName = key,
        Sources = new List<string> { "manual" },
        Inn = request.Inn ?? "",
        InnLat = request.InnLat ?? "",
        Manufacturer = request.Manufacturer ?? "",
        Composition = request.Composition ?? "",
        Indications = request.Indications ?? "",
        Contraindications = request.Contraindications ?? "",
        Usage = request.Usage ?? "",
        SideEffects = request.SideEffects ?? "",
        Interactions = request.Interactions ?? "",
        Overdose = request.Overdose ?? "",
        Storage = request.Storage ?? "",
        Dispensing = request.Dispensing ?? "",
        SourceUrl = "manual",
    };

    db.Drugs.Add(drug);
    await db.SaveChangesAsync();
    return Results.Ok(new { drug.Id, drug.Name, message = "Додано успішно" });
})
.WithName("AddDrugManually")
.WithDescription("Manually add a drug with full instruction data");

app.Run();

record ScrapeRequest(string Url);
record LinkImportRequest(List<string> Urls);
record ManualDrugRequest(
    string Name,
    string? Inn = null,
    string? InnLat = null,
    string? Manufacturer = null,
    string? Composition = null,
    string? Indications = null,
    string? Contraindications = null,
    string? Usage = null,
    string? SideEffects = null,
    string? Interactions = null,
    string? Overdose = null,
    string? Storage = null,
    string? Dispensing = null);
