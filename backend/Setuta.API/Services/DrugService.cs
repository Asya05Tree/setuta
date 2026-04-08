using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;
using Setuta.API.DTOs;
using Setuta.API.Models;

namespace Setuta.API.Services;

public class DrugService
{
    private readonly AppDbContext _db;
    private readonly ILogger<DrugService> _logger;

    public DrugService(AppDbContext db, ILogger<DrugService> logger)
    {
        _db = db;
        _logger = logger;
    }

    /// <summary>
    /// Fast, DB-only search. No HTTP requests ever.
    /// 1. Search main Drugs table → if found with full data, return.
    /// 2. Search DrugReferences table → if found, copy to Drugs and return.
    /// 3. If neither has it → return empty.
    /// </summary>
    public async Task<List<DrugSearchResultDto>> SearchAsync(string query)
    {
        if (string.IsNullOrWhiteSpace(query) || query.Length < 2)
            return [];

        var q = query.ToLowerInvariant();

        // Step 1: Search main Drugs table
        // Priority: exact starts-with first, then alphabetical
        var localResults = await _db.Drugs
            .Include(d => d.Synonyms)
            .Where(d =>
                EF.Functions.ILike(d.Name, $"%{q}%") ||
                EF.Functions.ILike(d.Inn, $"%{q}%") ||
                EF.Functions.ILike(d.InnLat, $"%{q}%") ||
                d.Synonyms.Any(s => EF.Functions.ILike(s.Name, $"%{q}%")))
            .OrderBy(d => EF.Functions.ILike(d.Name, $"{q}%") ? 0 : 1) // starts-with first
            .ThenBy(d => d.Name)  // then alphabetical
            .Take(20)
            .Select(d => new DrugSearchResultDto(
                d.Id,
                d.Name,
                d.Inn,
                d.Manufacturer,
                d.Synonyms.Select(s => s.Name).ToList()))
            .ToListAsync();

        // If we have enough results with full data, return
        if (localResults.Count >= 5)
            return localResults;

        // Step 2: Search DrugReferences table for additional matches
        var existingNames = localResults.Select(r => r.Name.ToLowerInvariant()).ToHashSet();

        var refResults = await _db.DrugReferences
            .Where(r =>
                EF.Functions.ILike(r.Name, $"%{q}%") ||
                EF.Functions.ILike(r.Inn, $"%{q}%"))
            .Where(r => r.Composition != "") // only references with actual data
            .OrderBy(r => EF.Functions.ILike(r.Name, $"{q}%") ? 0 : 1)
            .ThenBy(r => r.Name)
            .Take(20)
            .ToListAsync();

        foreach (var refDrug in refResults)
        {
            if (existingNames.Contains(refDrug.Name.ToLowerInvariant()))
                continue;

            // Copy from reference to main Drugs table
            try
            {
                var drug = await CopyReferenceToMainAsync(refDrug);
                if (drug != null)
                {
                    localResults.Add(new DrugSearchResultDto(
                        drug.Id,
                        drug.Name,
                        drug.Inn,
                        drug.Manufacturer,
                        []));
                    existingNames.Add(drug.Name.ToLowerInvariant());
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to copy reference drug: {Name}", refDrug.Name);
            }

            if (localResults.Count >= 15) break;
        }

        return localResults;
    }

    public async Task<DrugDetailDto?> GetByIdAsync(int id)
    {
        var drug = await _db.Drugs
            .Include(d => d.Synonyms)
            .Include(d => d.ActiveSubstances)
            .Include(d => d.InteractionEntries)
            .FirstOrDefaultAsync(d => d.Id == id);

        if (drug == null) return null;

        // If this drug has no composition, try to enrich from reference
        if (string.IsNullOrWhiteSpace(drug.Composition))
        {
            await TryEnrichFromReferenceAsync(drug);
        }

        return MapToDetail(drug);
    }

    public async Task<List<DrugDetailDto>> GetMultipleAsync(List<int> ids)
    {
        var drugs = await _db.Drugs
            .Include(d => d.Synonyms)
            .Include(d => d.ActiveSubstances)
            .Include(d => d.InteractionEntries)
            .Where(d => ids.Contains(d.Id))
            .ToListAsync();

        return drugs.Select(MapToDetail).ToList();
    }

    /// <summary>
    /// Copies a DrugReference entry into the main Drugs table.
    /// </summary>
    private async Task<Drug?> CopyReferenceToMainAsync(DrugReference refDrug)
    {
        // Check if already exists in main table
        var existing = await _db.Drugs
            .FirstOrDefaultAsync(d => EF.Functions.ILike(d.Name, refDrug.Name));

        if (existing != null)
        {
            // Enrich existing if it lacks data
            if (string.IsNullOrWhiteSpace(existing.Composition) && !string.IsNullOrWhiteSpace(refDrug.Composition))
            {
                await EnrichDrugFromReference(existing, refDrug);
            }
            return existing;
        }

        // Create new Drug from reference
        var drug = new Drug
        {
            Name = refDrug.Name,
            Inn = refDrug.Inn,
            InnLat = refDrug.InnLat,
            Manufacturer = refDrug.Manufacturer,
            Composition = refDrug.Composition,
            Indications = refDrug.Indications,
            Contraindications = refDrug.Contraindications,
            Usage = refDrug.Usage,
            SideEffects = refDrug.SideEffects,
            Interactions = refDrug.Interactions,
            Overdose = refDrug.Overdose,
            Storage = refDrug.Storage,
            Dispensing = refDrug.Dispensing,
            SourceUrl = refDrug.SourceUrl,
            ContraindicationKeywords = refDrug.ContraindicationKeywords,
            SideEffectKeywords = refDrug.SideEffectKeywords,
            OverdoseKeywords = refDrug.OverdoseKeywords,
        };

        // Deserialize structured data from JSON
        DeserializeStructuredData(drug, refDrug);

        _db.Drugs.Add(drug);
        await _db.SaveChangesAsync();
        return drug;
    }

    /// <summary>
    /// Tries to enrich a Drug from the reference table if it has more data.
    /// </summary>
    private async Task TryEnrichFromReferenceAsync(Drug drug)
    {
        var refDrug = await _db.DrugReferences
            .FirstOrDefaultAsync(r =>
                EF.Functions.ILike(r.Name, drug.Name) && r.Composition != "");

        if (refDrug == null) return;

        await EnrichDrugFromReference(drug, refDrug);
    }

    private async Task EnrichDrugFromReference(Drug drug, DrugReference refDrug)
    {
        var changed = false;

        if (string.IsNullOrWhiteSpace(drug.Composition) && !string.IsNullOrWhiteSpace(refDrug.Composition))
        { drug.Composition = refDrug.Composition; changed = true; }
        if (string.IsNullOrWhiteSpace(drug.Indications) && !string.IsNullOrWhiteSpace(refDrug.Indications))
        { drug.Indications = refDrug.Indications; changed = true; }
        if (string.IsNullOrWhiteSpace(drug.Contraindications) && !string.IsNullOrWhiteSpace(refDrug.Contraindications))
        { drug.Contraindications = refDrug.Contraindications; changed = true; }
        if (string.IsNullOrWhiteSpace(drug.Usage) && !string.IsNullOrWhiteSpace(refDrug.Usage))
        { drug.Usage = refDrug.Usage; changed = true; }
        if (string.IsNullOrWhiteSpace(drug.SideEffects) && !string.IsNullOrWhiteSpace(refDrug.SideEffects))
        { drug.SideEffects = refDrug.SideEffects; changed = true; }
        if (string.IsNullOrWhiteSpace(drug.Interactions) && !string.IsNullOrWhiteSpace(refDrug.Interactions))
        { drug.Interactions = refDrug.Interactions; changed = true; }
        if (string.IsNullOrWhiteSpace(drug.Overdose) && !string.IsNullOrWhiteSpace(refDrug.Overdose))
        { drug.Overdose = refDrug.Overdose; changed = true; }
        if (string.IsNullOrWhiteSpace(drug.Storage) && !string.IsNullOrWhiteSpace(refDrug.Storage))
        { drug.Storage = refDrug.Storage; changed = true; }
        if (string.IsNullOrWhiteSpace(drug.Dispensing) && !string.IsNullOrWhiteSpace(refDrug.Dispensing))
        { drug.Dispensing = refDrug.Dispensing; changed = true; }
        if (string.IsNullOrWhiteSpace(drug.Inn) && !string.IsNullOrWhiteSpace(refDrug.Inn))
        { drug.Inn = refDrug.Inn; changed = true; }
        if (string.IsNullOrWhiteSpace(drug.Manufacturer) && !string.IsNullOrWhiteSpace(refDrug.Manufacturer))
        { drug.Manufacturer = refDrug.Manufacturer; changed = true; }

        if (drug.ContraindicationKeywords.Count == 0 && refDrug.ContraindicationKeywords.Count > 0)
        { drug.ContraindicationKeywords = refDrug.ContraindicationKeywords; changed = true; }
        if (drug.SideEffectKeywords.Count == 0 && refDrug.SideEffectKeywords.Count > 0)
        { drug.SideEffectKeywords = refDrug.SideEffectKeywords; changed = true; }
        if (drug.OverdoseKeywords.Count == 0 && refDrug.OverdoseKeywords.Count > 0)
        { drug.OverdoseKeywords = refDrug.OverdoseKeywords; changed = true; }

        // Deserialize structured data if Drug has none
        if (drug.ActiveSubstances.Count == 0 || drug.InteractionEntries.Count == 0)
        {
            DeserializeStructuredData(drug, refDrug);
            changed = true;
        }

        if (changed)
        {
            drug.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
        }
    }

    /// <summary>
    /// Deserializes ActiveSubstances and InteractionEntries from reference JSON fields.
    /// </summary>
    private static void DeserializeStructuredData(Drug drug, DrugReference refDrug)
    {
        if (drug.ActiveSubstances.Count == 0 && refDrug.ActiveSubstancesJson != "[]")
        {
            try
            {
                var substances = JsonSerializer.Deserialize<List<SubstanceJson>>(
                    refDrug.ActiveSubstancesJson, JsonOpts);
                if (substances != null)
                {
                    foreach (var s in substances)
                    {
                        drug.ActiveSubstances.Add(new DrugActiveSubstance
                        {
                            NameUa = s.NameUa ?? "",
                            NameLat = s.NameLat ?? "",
                            Concentration = s.Concentration ?? "",
                        });
                    }
                }
            }
            catch { /* invalid JSON — skip */ }
        }

        if (drug.InteractionEntries.Count == 0 && refDrug.InteractionEntriesJson != "[]")
        {
            try
            {
                var interactions = JsonSerializer.Deserialize<List<InteractionJson>>(
                    refDrug.InteractionEntriesJson, JsonOpts);
                if (interactions != null)
                {
                    foreach (var i in interactions)
                    {
                        drug.InteractionEntries.Add(new DrugInteraction
                        {
                            SubstanceName = i.SubstanceName ?? "",
                            Type = i.Type ?? "",
                            Quote = i.Quote ?? "",
                        });
                    }
                }
            }
            catch { /* invalid JSON — skip */ }
        }
    }

    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private record SubstanceJson(string? NameUa, string? NameLat, string? Concentration);
    private record InteractionJson(string? SubstanceName, string? Type, string? Quote);

    private static DrugDetailDto MapToDetail(Drug drug) => new(
        drug.Id,
        drug.Name,
        drug.Inn,
        drug.InnLat,
        drug.Manufacturer,
        drug.Composition,
        drug.Indications,
        drug.Contraindications,
        drug.Usage,
        drug.SideEffects,
        drug.Interactions,
        drug.Overdose,
        drug.Storage,
        drug.Dispensing,
        drug.Synonyms.Select(s => s.Name).ToList(),
        drug.ActiveSubstances.Select(s => new ActiveSubstanceDto(s.NameUa, s.NameLat, s.Concentration)).ToList(),
        drug.InteractionEntries.Select(i => new InteractionEntryDto(i.SubstanceName, i.Type, i.Quote)).ToList(),
        drug.ContraindicationKeywords,
        drug.SideEffectKeywords,
        drug.OverdoseKeywords
    );
}
