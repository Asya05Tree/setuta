using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;
using Setuta.API.DTOs;
using Setuta.API.Models;

namespace Setuta.API.Services;

/// <summary>
/// Read-side service for the main Drug table.
///
/// Architecture:
///   • DrugReferences holds the *raw* per-source catalogs (one row per source per drug).
///     Each importer (DRLZ / Compendium / Tabletki) writes its own rows tagged with Source.
///     There is NO cross-source dedup in DrugReferences — each source can be complete.
///
///   • Drugs holds the *canonical* user-facing entries. One row per NormalizedName,
///     materialized lazily by merging all DrugReference rows that share that key.
///     Field-level priority when merging: compendium > tabletki > drlz > manual.
///
/// Search flow:
///   1. Look in Drugs (by name / inn / normalized key).
///   2. If not enough, query DrugReferences, GROUP BY NormalizedName, and materialize
///      one canonical Drug per group via MaterializeCanonicalAsync.
///   3. Return everything.
/// </summary>
public class DrugService
{
    private readonly AppDbContext _db;
    private readonly ILogger<DrugService> _logger;

    /// <summary>
    /// Source priority for field merging. First non-empty value wins.
    /// Compendium gives the most detailed official instructions, Tabletki adds commercial
    /// metadata, DRLZ is the bare registry.
    /// </summary>
    private static readonly string[] SourcePriority = ["compendium", "tabletki", "drlz", "manual"];

    public DrugService(AppDbContext db, ILogger<DrugService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task<List<DrugSearchResultDto>> SearchAsync(string query)
    {
        if (string.IsNullOrWhiteSpace(query) || query.Length < 2)
            return [];

        var q = query.ToLowerInvariant();
        var normalizedQ = NameNormalizer.Normalize(query);

        // Step 1: search canonical Drugs table
        var localResults = await _db.Drugs
            .Include(d => d.Synonyms)
            .Where(d =>
                EF.Functions.ILike(d.Name, $"%{q}%") ||
                EF.Functions.ILike(d.Inn, $"%{q}%") ||
                EF.Functions.ILike(d.InnLat, $"%{q}%") ||
                (normalizedQ != "" && EF.Functions.ILike(d.NormalizedName, $"%{normalizedQ}%")) ||
                d.Synonyms.Any(s => EF.Functions.ILike(s.Name, $"%{q}%")))
            .OrderBy(d => EF.Functions.ILike(d.Name, $"{q}%") ? 0 : 1)
            .ThenBy(d => d.Name)
            .Take(20)
            .ToListAsync();

        var seenKeys = new HashSet<string>(
            localResults.Select(d => d.NormalizedName).Where(k => !string.IsNullOrEmpty(k)),
            StringComparer.Ordinal);

        if (localResults.Count >= 5)
            return localResults.Select(MapToSearchDto).ToList();

        // Step 2: pull matching reference rows, group by NormalizedName
        var refMatches = await _db.DrugReferences
            .Where(r =>
                (EF.Functions.ILike(r.Name, $"%{q}%") ||
                 EF.Functions.ILike(r.Inn, $"%{q}%") ||
                 (normalizedQ != "" && EF.Functions.ILike(r.NameNormalized, $"%{normalizedQ}%"))) &&
                r.NameNormalized != "")
            .OrderBy(r => EF.Functions.ILike(r.Name, $"{q}%") ? 0 : 1)
            .ThenBy(r => r.Name)
            .Take(120) // enough headroom for groups of up to 3 sources × ~40 distinct drugs
            .ToListAsync();

        var groups = refMatches
            .GroupBy(r => r.NameNormalized, StringComparer.Ordinal)
            .Where(g => !seenKeys.Contains(g.Key))
            .Take(15)
            .ToList();

        foreach (var group in groups)
        {
            try
            {
                var canonical = await MaterializeCanonicalAsync(group.Key, group.ToList());
                if (canonical != null)
                {
                    localResults.Add(canonical);
                    seenKeys.Add(canonical.NormalizedName);
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to materialize canonical drug for key '{Key}'", group.Key);
            }

            if (localResults.Count >= 15) break;
        }

        return localResults.Select(MapToSearchDto).ToList();
    }

    public async Task<DrugDetailDto?> GetByIdAsync(int id)
    {
        var drug = await _db.Drugs
            .Include(d => d.Synonyms)
            .Include(d => d.ActiveSubstances)
            .Include(d => d.InteractionEntries)
            .FirstOrDefaultAsync(d => d.Id == id);

        if (drug == null) return null;

        // If this drug is missing fields, try to enrich from any reference rows that
        // share its NormalizedName but haven't been merged in yet.
        if (string.IsNullOrWhiteSpace(drug.Composition) && !string.IsNullOrEmpty(drug.NormalizedName))
        {
            await TryEnrichFromReferencesAsync(drug);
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
    /// Bulk-materializes all DrugReference groups into canonical Drug rows.
    /// Groups references by NormalizedName, merges fields by priority, and creates
    /// Drug entries that don't already exist. This is the "copy" operation —
    /// populating the user-facing Drugs table from the raw DrugReferences.
    /// </summary>
    public async Task<int> BulkMaterializeAsync(CancellationToken ct = default)
    {
        var allKeys = await _db.DrugReferences
            .Where(r => r.NameNormalized != "")
            .Select(r => r.NameNormalized)
            .Distinct()
            .ToListAsync(ct);

        var existingKeys = new HashSet<string>(
            await _db.Drugs
                .Where(d => d.NormalizedName != "")
                .Select(d => d.NormalizedName)
                .ToListAsync(ct),
            StringComparer.Ordinal);

        var newKeys = allKeys.Where(k => !existingKeys.Contains(k)).ToList();
        _logger.LogInformation("BulkMaterialize: {Total} reference keys, {Existing} already in Drugs, {New} to create",
            allKeys.Count, existingKeys.Count, newKeys.Count);

        var created = 0;
        const int batchSize = 50;

        for (int i = 0; i < newKeys.Count; i += batchSize)
        {
            ct.ThrowIfCancellationRequested();

            var batchKeys = newKeys.Skip(i).Take(batchSize).ToList();
            var refs = await _db.DrugReferences
                .Where(r => batchKeys.Contains(r.NameNormalized))
                .ToListAsync(ct);

            var groups = refs.GroupBy(r => r.NameNormalized, StringComparer.Ordinal);

            foreach (var group in groups)
            {
                try
                {
                    var ordered = group
                        .OrderBy(r => Array.IndexOf(SourcePriority, r.Source) is var idx && idx >= 0 ? idx : int.MaxValue)
                        .ToList();

                    var drug = new Drug
                    {
                        NormalizedName = group.Key,
                        Name = NameNormalizer.ToDisplay(group.Key),
                    };
                    MergeReferencesIntoDrug(drug, ordered);
                    _db.Drugs.Add(drug);
                    created++;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "BulkMaterialize: failed for key '{Key}'", group.Key);
                }
            }

            await _db.SaveChangesAsync(ct);

            if (created % 500 == 0 && created > 0)
                _logger.LogInformation("BulkMaterialize: created {Count}/{Total} drugs", created, newKeys.Count);
        }

        _logger.LogInformation("BulkMaterialize complete: created {Count} canonical drugs", created);
        return created;
    }

    /// <summary>
    /// Materializes (or refreshes) a single canonical Drug for a given NormalizedName key.
    /// If a Drug with this key already exists, merges any new reference data into it.
    /// Otherwise creates a new Drug row.
    /// </summary>
    private async Task<Drug?> MaterializeCanonicalAsync(string key, List<DrugReference> referenceRows)
    {
        if (string.IsNullOrEmpty(key) || referenceRows.Count == 0) return null;

        // Sort by source priority (compendium first, then tabletki, drlz, manual, then anything else)
        var ordered = referenceRows
            .OrderBy(r => Array.IndexOf(SourcePriority, r.Source) is var idx && idx >= 0 ? idx : int.MaxValue)
            .ToList();

        var existing = await _db.Drugs
            .Include(d => d.Synonyms)
            .Include(d => d.ActiveSubstances)
            .Include(d => d.InteractionEntries)
            .FirstOrDefaultAsync(d => d.NormalizedName == key);

        if (existing != null)
        {
            // Refresh display name in case it was set earlier from a messy raw value
            existing.Name = NameNormalizer.ToDisplay(key);
            MergeReferencesIntoDrug(existing, ordered);
            await _db.SaveChangesAsync();
            return existing;
        }

        var drug = new Drug
        {
            NormalizedName = key,
            // Canonical display name = title-cased normalized key, e.g. "дуфалак" → "Дуфалак".
            // This guarantees the user sees the brand name without ®, dosage suffixes, etc.
            // The raw scraped names are still kept on the DrugReference rows for traceability.
            Name = NameNormalizer.ToDisplay(key),
        };
        MergeReferencesIntoDrug(drug, ordered);
        _db.Drugs.Add(drug);
        await _db.SaveChangesAsync();
        return drug;
    }

    /// <summary>
    /// Looks up reference rows for the same NormalizedName across all sources and merges
    /// any field that the canonical Drug is currently missing.
    /// </summary>
    private async Task TryEnrichFromReferencesAsync(Drug drug)
    {
        var refs = await _db.DrugReferences
            .Where(r => r.NameNormalized == drug.NormalizedName)
            .ToListAsync();

        if (refs.Count == 0) return;

        var ordered = refs
            .OrderBy(r => Array.IndexOf(SourcePriority, r.Source) is var idx && idx >= 0 ? idx : int.MaxValue)
            .ToList();

        MergeReferencesIntoDrug(drug, ordered);
        await _db.SaveChangesAsync();
    }

    /// <summary>
    /// Merges a list of reference rows (already ordered by priority) into a Drug.
    /// For each scalar field, the first non-empty value from the ordered list wins.
    /// Existing non-empty values on the Drug are preserved.
    /// </summary>
    private static void MergeReferencesIntoDrug(Drug drug, List<DrugReference> orderedRefs)
    {
        string Pick(Func<DrugReference, string> selector, string current)
        {
            if (!string.IsNullOrWhiteSpace(current)) return current;
            foreach (var r in orderedRefs)
            {
                var v = selector(r);
                if (!string.IsNullOrWhiteSpace(v)) return v;
            }
            return current;
        }

        List<string> PickList(Func<DrugReference, List<string>> selector, List<string> current)
        {
            if (current.Count > 0) return current;
            foreach (var r in orderedRefs)
            {
                var v = selector(r);
                if (v.Count > 0) return v;
            }
            return current;
        }

        drug.Inn = Pick(r => r.Inn, drug.Inn);
        drug.InnLat = Pick(r => r.InnLat, drug.InnLat);
        drug.Manufacturer = Pick(r => r.Manufacturer, drug.Manufacturer);
        drug.Composition = Pick(r => r.Composition, drug.Composition);
        drug.Indications = Pick(r => r.Indications, drug.Indications);
        drug.Contraindications = Pick(r => r.Contraindications, drug.Contraindications);
        drug.Usage = Pick(r => r.Usage, drug.Usage);
        drug.SideEffects = Pick(r => r.SideEffects, drug.SideEffects);
        drug.Interactions = Pick(r => r.Interactions, drug.Interactions);
        drug.Overdose = Pick(r => r.Overdose, drug.Overdose);
        drug.Storage = Pick(r => r.Storage, drug.Storage);
        drug.Dispensing = Pick(r => r.Dispensing, drug.Dispensing);

        // Prefer SourceUrl from the highest-priority ref that has an http URL
        if (string.IsNullOrWhiteSpace(drug.SourceUrl) || !drug.SourceUrl.StartsWith("http"))
        {
            foreach (var r in orderedRefs)
            {
                if (!string.IsNullOrWhiteSpace(r.SourceUrl) && r.SourceUrl.StartsWith("http"))
                {
                    drug.SourceUrl = r.SourceUrl;
                    break;
                }
            }
            // Fall back to whatever the highest-priority ref has (e.g. "drlz-registry")
            if (string.IsNullOrWhiteSpace(drug.SourceUrl) && orderedRefs.Count > 0)
                drug.SourceUrl = orderedRefs[0].SourceUrl;
        }

        drug.ContraindicationKeywords = PickList(r => r.ContraindicationKeywords, drug.ContraindicationKeywords);
        drug.SideEffectKeywords = PickList(r => r.SideEffectKeywords, drug.SideEffectKeywords);
        drug.OverdoseKeywords = PickList(r => r.OverdoseKeywords, drug.OverdoseKeywords);

        // Structured data: take the first ref (in priority order) that has any
        if (drug.ActiveSubstances.Count == 0)
        {
            foreach (var r in orderedRefs)
            {
                if (TryDeserializeSubstances(r.ActiveSubstancesJson, out var subs) && subs.Count > 0)
                {
                    foreach (var s in subs)
                    {
                        drug.ActiveSubstances.Add(new DrugActiveSubstance
                        {
                            NameUa = s.NameUa ?? "",
                            NameLat = s.NameLat ?? "",
                            Concentration = s.Concentration ?? "",
                        });
                    }
                    break;
                }
            }
        }

        if (drug.InteractionEntries.Count == 0)
        {
            foreach (var r in orderedRefs)
            {
                if (TryDeserializeInteractions(r.InteractionEntriesJson, out var ints) && ints.Count > 0)
                {
                    foreach (var i in ints)
                    {
                        drug.InteractionEntries.Add(new DrugInteraction
                        {
                            SubstanceName = i.SubstanceName ?? "",
                            Type = i.Type ?? "",
                            Quote = i.Quote ?? "",
                        });
                    }
                    break;
                }
            }
        }

        // Track which sources contributed
        foreach (var r in orderedRefs)
        {
            if (!string.IsNullOrEmpty(r.Source) && !drug.Sources.Contains(r.Source))
                drug.Sources.Add(r.Source);
        }

        drug.UpdatedAt = DateTime.UtcNow;
    }

    private static bool TryDeserializeSubstances(string json, out List<SubstanceJson> result)
    {
        result = [];
        if (string.IsNullOrWhiteSpace(json) || json == "[]") return false;
        try
        {
            var parsed = JsonSerializer.Deserialize<List<SubstanceJson>>(json, JsonOpts);
            if (parsed != null) result = parsed;
            return result.Count > 0;
        }
        catch
        {
            return false;
        }
    }

    private static bool TryDeserializeInteractions(string json, out List<InteractionJson> result)
    {
        result = [];
        if (string.IsNullOrWhiteSpace(json) || json == "[]") return false;
        try
        {
            var parsed = JsonSerializer.Deserialize<List<InteractionJson>>(json, JsonOpts);
            if (parsed != null) result = parsed;
            return result.Count > 0;
        }
        catch
        {
            return false;
        }
    }

    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private record SubstanceJson(string? NameUa, string? NameLat, string? Concentration);
    private record InteractionJson(string? SubstanceName, string? Type, string? Quote);

    private static DrugSearchResultDto MapToSearchDto(Drug d) => new(
        d.Id,
        d.Name,
        d.Inn,
        d.Manufacturer,
        d.Synonyms.Select(s => s.Name).ToList());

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
