using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;
using Setuta.API.Models;

namespace Setuta.API.Services;

/// <summary>
/// Exports drugs from the database to JSON files, grouped by source.
/// Files are written to docs/data/ in the project root.
/// </summary>
public class DrugFileExporter
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<DrugFileExporter> _logger;
    private readonly string _outputDir;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    public DrugFileExporter(IServiceScopeFactory scopeFactory, ILogger<DrugFileExporter> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;

        // Resolve docs/data/ relative to the project root
        var projectRoot = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", ".."));
        _outputDir = Path.Combine(projectRoot, "docs", "data");
    }

    /// <summary>
    /// Exports drugs from all three sources to separate JSON files.
    /// Returns a summary of how many drugs were written per source.
    /// </summary>
    public async Task<Dictionary<string, int>> ExportAllAsync()
    {
        Directory.CreateDirectory(_outputDir);

        var result = new Dictionary<string, int>();

        result["drlz"] = await ExportSourceAsync("drlz");
        result["compendium"] = await ExportSourceAsync("compendium");
        result["tabletki"] = await ExportSourceAsync("tabletki");

        return result;
    }

    /// <summary>
    /// Exports drugs from a single source to its JSON file.
    /// Source data comes from DrugReferences (the per-source raw catalogs).
    /// </summary>
    public async Task<int> ExportSourceAsync(string source)
    {
        Directory.CreateDirectory(_outputDir);

        var json = await GetSourceJsonAsync(source);
        var filePath = Path.Combine(_outputDir, $"{source}_drugs.json");
        await File.WriteAllTextAsync(filePath, json);

        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var count = await db.DrugReferences.CountAsync(r => r.Source == source);

        _logger.LogInformation("Exported {Count} drugs from {Source} to {File}", count, source, filePath);
        return count;
    }

    /// <summary>
    /// Returns drugs from a source as a JSON string (for the GET endpoint).
    /// </summary>
    public async Task<string> GetSourceJsonAsync(string source)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var refs = await db.DrugReferences
            .Where(r => r.Source == source)
            .OrderBy(r => r.Name)
            .ToListAsync();

        var exportEntries = refs.Select(MapToExport).ToList();
        return JsonSerializer.Serialize(exportEntries, JsonOptions);
    }

    private static DrugExportEntry MapToExport(DrugReference r)
    {
        var subs = TryDeserialize<List<ActiveSubstanceExport>>(r.ActiveSubstancesJson);
        var ints = TryDeserialize<List<InteractionExport>>(r.InteractionEntriesJson);

        return new DrugExportEntry
        {
            Name = r.Name,
            Inn = NonEmpty(r.Inn),
            InnLat = NonEmpty(r.InnLat),
            Manufacturer = NonEmpty(r.Manufacturer),
            Composition = NonEmpty(r.Composition),
            Indications = NonEmpty(r.Indications),
            Contraindications = NonEmpty(r.Contraindications),
            Usage = NonEmpty(r.Usage),
            SideEffects = NonEmpty(r.SideEffects),
            Interactions = NonEmpty(r.Interactions),
            Overdose = NonEmpty(r.Overdose),
            Storage = NonEmpty(r.Storage),
            Dispensing = NonEmpty(r.Dispensing),
            SourceUrl = NonEmpty(r.SourceUrl),
            ActiveSubstances = subs?.Count > 0 ? subs : null,
            InteractionEntries = ints?.Count > 0 ? ints : null,
            Synonyms = null,
            ContraindicationKeywords = r.ContraindicationKeywords.Count > 0 ? r.ContraindicationKeywords : null,
            SideEffectKeywords = r.SideEffectKeywords.Count > 0 ? r.SideEffectKeywords : null,
            OverdoseKeywords = r.OverdoseKeywords.Count > 0 ? r.OverdoseKeywords : null,
        };
    }

    private static T? TryDeserialize<T>(string json) where T : class
    {
        if (string.IsNullOrWhiteSpace(json) || json == "[]") return null;
        try { return JsonSerializer.Deserialize<T>(json, new JsonSerializerOptions { PropertyNameCaseInsensitive = true }); }
        catch { return null; }
    }

    private static string? NonEmpty(string value) =>
        string.IsNullOrWhiteSpace(value) ? null : value;
}

// DTOs for the export files

class DrugExportEntry
{
    public string Name { get; set; } = "";
    public string? Inn { get; set; }
    public string? InnLat { get; set; }
    public string? Manufacturer { get; set; }
    public string? Composition { get; set; }
    public string? Indications { get; set; }
    public string? Contraindications { get; set; }
    public string? Usage { get; set; }
    public string? SideEffects { get; set; }
    public string? Interactions { get; set; }
    public string? Overdose { get; set; }
    public string? Storage { get; set; }
    public string? Dispensing { get; set; }
    public string? SourceUrl { get; set; }
    public List<ActiveSubstanceExport>? ActiveSubstances { get; set; }
    public List<InteractionExport>? InteractionEntries { get; set; }
    public List<string>? Synonyms { get; set; }
    public List<string>? ContraindicationKeywords { get; set; }
    public List<string>? SideEffectKeywords { get; set; }
    public List<string>? OverdoseKeywords { get; set; }
}

class ActiveSubstanceExport
{
    public string NameUa { get; set; } = "";
    public string? NameLat { get; set; }
    public string? Concentration { get; set; }
}

class InteractionExport
{
    public string SubstanceName { get; set; } = "";
    public string Type { get; set; } = "";
    public string Quote { get; set; } = "";
}
