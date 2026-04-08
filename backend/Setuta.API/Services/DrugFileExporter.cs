using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;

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
    /// </summary>
    public async Task<int> ExportSourceAsync(string source)
    {
        Directory.CreateDirectory(_outputDir);

        var json = await GetSourceJsonAsync(source);
        var filePath = Path.Combine(_outputDir, $"{source}_drugs.json");
        await File.WriteAllTextAsync(filePath, json);

        // Count entries (deserialize is wasteful but simple; count from DB instead)
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var count = await GetSourceQuery(db, source).CountAsync();

        _logger.LogInformation("Exported {Count} drugs from {Source} to {File}", count, source, filePath);
        return count;
    }

    private static IQueryable<Models.Drug> GetSourceQuery(AppDbContext db, string source) => source switch
    {
        "drlz" => db.Drugs
            .Where(d => d.SourceUrl == "drlz-registry"
                || (d.SourceUrl != "" && !d.SourceUrl.Contains("compendium") && !d.SourceUrl.Contains("tabletki") && d.SourceUrl != "manual")),
        "compendium" => db.Drugs
            .Where(d => d.SourceUrl.Contains("compendium")),
        "tabletki" => db.Drugs
            .Where(d => d.SourceUrl.Contains("tabletki")),
        _ => throw new ArgumentException($"Unknown source: {source}")
    };

    /// <summary>
    /// Returns drugs from a source as a JSON string (for the GET endpoint).
    /// </summary>
    public async Task<string> GetSourceJsonAsync(string source)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var drugs = await GetSourceQuery(db, source)
            .Include(d => d.ActiveSubstances)
            .Include(d => d.InteractionEntries)
            .Include(d => d.Synonyms)
            .OrderBy(d => d.Name)
            .ToListAsync();

        var exportEntries = drugs.Select(MapToExport).ToList();
        return JsonSerializer.Serialize(exportEntries, JsonOptions);
    }

    private DrugExportEntry MapToExport(Models.Drug d) => new()
    {
        Name = d.Name,
        Inn = NonEmpty(d.Inn),
        InnLat = NonEmpty(d.InnLat),
        Manufacturer = NonEmpty(d.Manufacturer),
        Composition = NonEmpty(d.Composition),
        Indications = NonEmpty(d.Indications),
        Contraindications = NonEmpty(d.Contraindications),
        Usage = NonEmpty(d.Usage),
        SideEffects = NonEmpty(d.SideEffects),
        Interactions = NonEmpty(d.Interactions),
        Overdose = NonEmpty(d.Overdose),
        Storage = NonEmpty(d.Storage),
        Dispensing = NonEmpty(d.Dispensing),
        SourceUrl = NonEmpty(d.SourceUrl),
        ActiveSubstances = d.ActiveSubstances.Count > 0
            ? d.ActiveSubstances.Select(s => new ActiveSubstanceExport
            {
                NameUa = s.NameUa,
                NameLat = NonEmpty(s.NameLat),
                Concentration = NonEmpty(s.Concentration),
            }).ToList()
            : null,
        InteractionEntries = d.InteractionEntries.Count > 0
            ? d.InteractionEntries.Select(i => new InteractionExport
            {
                SubstanceName = i.SubstanceName,
                Type = i.Type,
                Quote = i.Quote,
            }).ToList()
            : null,
        Synonyms = d.Synonyms.Count > 0
            ? d.Synonyms.Select(s => s.Name).ToList()
            : null,
        ContraindicationKeywords = d.ContraindicationKeywords.Count > 0 ? d.ContraindicationKeywords : null,
        SideEffectKeywords = d.SideEffectKeywords.Count > 0 ? d.SideEffectKeywords : null,
        OverdoseKeywords = d.OverdoseKeywords.Count > 0 ? d.OverdoseKeywords : null,
    };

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
