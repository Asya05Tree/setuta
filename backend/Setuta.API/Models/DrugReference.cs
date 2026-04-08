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
    public string NameNormalized { get; set; } = string.Empty; // lowercase for fast search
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
}
