namespace Setuta.API.Models;

/// <summary>
/// Reference/cache table populated daily from external sources (tabletki.ua, compendium, DRLZ).
/// This is the "second DB" — user-facing Drug table never does HTTP requests.
/// When user searches and main Drug table doesn't have full data, we look here and copy over.
/// </summary>
public class DrugReference
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string NameNormalized { get; set; } = string.Empty; // canonical key (NameNormalizer)
    /// <summary>
    /// Which scraper produced this row: "drlz" | "compendium" | "tabletki" | "manual".
    /// Each source maintains its own complete catalog — no cross-source dedup at write time.
    /// Merge happens lazily in DrugService when materializing into the main Drug table.
    /// </summary>
    public string Source { get; set; } = string.Empty;
    public string Inn { get; set; } = string.Empty;
    public string InnLat { get; set; } = string.Empty;
    public string Manufacturer { get; set; } = string.Empty;
    public string Composition { get; set; } = string.Empty;
    public string Indications { get; set; } = string.Empty;
    public string Contraindications { get; set; } = string.Empty;
    public string Usage { get; set; } = string.Empty;
    public string SideEffects { get; set; } = string.Empty;
    public string Interactions { get; set; } = string.Empty;
    public string Overdose { get; set; } = string.Empty;
    public string Storage { get; set; } = string.Empty;
    public string Dispensing { get; set; } = string.Empty;
    public string SourceUrl { get; set; } = string.Empty;

    // Structured data stored as JSON-like text for simplicity in reference table
    public string ActiveSubstancesJson { get; set; } = "[]";
    public string InteractionEntriesJson { get; set; } = "[]";

    public List<string> ContraindicationKeywords { get; set; } = [];
    public List<string> SideEffectKeywords { get; set; } = [];
    public List<string> OverdoseKeywords { get; set; } = [];

    public DateTime ScrapedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Builds a DrugReference row from a scraped (in-memory) Drug object.
    /// Used by Compendium and Tabletki crawlers — they share a Drug-shaped scraper output.
    /// </summary>
    public static DrugReference FromScrapedDrug(Drug scraped, string source, string normalizedName, string sourceUrl)
    {
        var refEntry = new DrugReference
        {
            Name = scraped.Name,
            NameNormalized = normalizedName,
            Source = source,
            Inn = scraped.Inn,
            InnLat = scraped.InnLat,
            Manufacturer = scraped.Manufacturer,
            Composition = scraped.Composition,
            Indications = scraped.Indications,
            Contraindications = scraped.Contraindications,
            Usage = scraped.Usage,
            SideEffects = scraped.SideEffects,
            Interactions = scraped.Interactions,
            Overdose = scraped.Overdose,
            Storage = scraped.Storage,
            Dispensing = scraped.Dispensing,
            SourceUrl = sourceUrl,
            ContraindicationKeywords = scraped.ContraindicationKeywords,
            SideEffectKeywords = scraped.SideEffectKeywords,
            OverdoseKeywords = scraped.OverdoseKeywords,
            ScrapedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        };

        if (scraped.ActiveSubstances.Count > 0)
        {
            refEntry.ActiveSubstancesJson = System.Text.Json.JsonSerializer.Serialize(
                scraped.ActiveSubstances.Select(s => new { s.NameUa, s.NameLat, s.Concentration }));
        }
        if (scraped.InteractionEntries.Count > 0)
        {
            refEntry.InteractionEntriesJson = System.Text.Json.JsonSerializer.Serialize(
                scraped.InteractionEntries.Select(i => new { i.SubstanceName, i.Type, i.Quote }));
        }

        return refEntry;
    }
}
