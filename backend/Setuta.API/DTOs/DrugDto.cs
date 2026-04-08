namespace Setuta.API.DTOs;

public record DrugSearchResultDto(
    int Id,
    string Name,
    string Inn,
    string Manufacturer,
    List<string> Synonyms
);

public record DrugDetailDto(
    int Id,
    string Name,
    string Inn,
    string InnLat,
    string Manufacturer,
    string Composition,
    string Indications,
    string Contraindications,
    string Usage,
    string SideEffects,
    string Interactions,
    string Overdose,
    string Storage,
    string Dispensing,
    List<string> Synonyms,
    List<ActiveSubstanceDto> ActiveSubstances,
    List<InteractionEntryDto> InteractionEntries,
    List<string> ContraindicationKeywords,
    List<string> SideEffectKeywords,
    List<string> OverdoseKeywords
);

public record ActiveSubstanceDto(string NameUa, string NameLat, string Concentration);
public record InteractionEntryDto(string SubstanceName, string Type, string Quote);

public record RecommendedKitItemDto(
    int Id,
    string NameUa,
    string NameEn,
    string Category,
    List<string> Keywords
);
