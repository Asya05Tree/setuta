namespace Setuta.API.Models;

public class Drug
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    /// <summary>
    /// Canonical key produced by NameNormalizer. One Drug per NormalizedName.
    /// Populated from the most-complete reference row when materialized.
    /// </summary>
    public string NormalizedName { get; set; } = string.Empty;
    /// <summary>
    /// Sources that contributed data to this canonical entry.
    /// Subset of {"drlz", "compendium", "tabletki", "manual"}.
    /// </summary>
    public List<string> Sources { get; set; } = [];
    public string Inn { get; set; } = string.Empty; // International nonproprietary name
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

    // Structured arrays stored as related entities
    public List<DrugSynonym> Synonyms { get; set; } = [];
    public List<DrugActiveSubstance> ActiveSubstances { get; set; } = [];
    public List<DrugInteraction> InteractionEntries { get; set; } = [];
    public List<string> ContraindicationKeywords { get; set; } = [];
    public List<string> SideEffectKeywords { get; set; } = [];
    public List<string> OverdoseKeywords { get; set; } = [];

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class DrugSynonym
{
    public int Id { get; set; }
    public int DrugId { get; set; }
    public string Name { get; set; } = string.Empty;
    public Drug Drug { get; set; } = null!;
}

public class DrugActiveSubstance
{
    public int Id { get; set; }
    public int DrugId { get; set; }
    public string NameUa { get; set; } = string.Empty;
    public string NameLat { get; set; } = string.Empty;
    public string Concentration { get; set; } = string.Empty;
    public Drug Drug { get; set; } = null!;
}

public class DrugInteraction
{
    public int Id { get; set; }
    public int DrugId { get; set; }
    public string SubstanceName { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public string Quote { get; set; } = string.Empty;
    public Drug Drug { get; set; } = null!;
}
