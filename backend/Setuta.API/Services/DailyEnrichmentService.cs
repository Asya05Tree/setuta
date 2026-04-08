using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;
using Setuta.API.Models;

namespace Setuta.API.Services;

/// <summary>
/// Background service that populates the DrugReference (cache) table daily.
/// Scrapes tabletki.ua, compendium.com.ua and DRLZ to fill the reference DB.
/// The main Drug table is NEVER touched here — only DrugReference.
/// Search flow: user searches → main Drugs table → if incomplete, look in DrugReferences → copy to Drugs.
/// </summary>
public class DailyEnrichmentService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<DailyEnrichmentService> _logger;
    private static readonly TimeSpan Interval = TimeSpan.FromHours(24);

    public DailyEnrichmentService(IServiceScopeFactory scopeFactory, ILogger<DailyEnrichmentService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Wait for app to fully start
        _logger.LogInformation("Reference DB service registered. First run in 2 minutes.");
        await Task.Delay(TimeSpan.FromMinutes(2), stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                _logger.LogInformation("=== Reference DB daily update started ===");
                await PopulateReferenceDbAsync(stoppingToken);
                _logger.LogInformation("=== Reference DB daily update finished ===");
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Reference DB update failed");
            }

            await Task.Delay(Interval, stoppingToken);
        }
    }

    private async Task PopulateReferenceDbAsync(CancellationToken ct)
    {
        var stats = new Stats();

        // Phase 1: Import from DRLZ registry (basic data: name, INN, manufacturer)
        await ImportDrlzToReferenceAsync(stats, ct);

        // Phase 2: Enrich reference entries from tabletki.ua (full instructions)
        await EnrichFromTabletkiAsync(stats, ct);

        // Phase 3: Enrich remaining from compendium.com.ua
        await EnrichFromCompendiumAsync(stats, ct);

        // Phase 4: Refresh stale entries (older than 30 days)
        await RefreshStaleAsync(stats, ct);

        _logger.LogInformation(
            "Reference DB update: drlz={Drlz}, tabletki={Tabletki}, compendium={Compendium}, " +
            "refreshed={Refreshed}, skipped={Skipped}, failed={Failed}",
            stats.Drlz, stats.Tabletki, stats.Compendium, stats.Refreshed, stats.Skipped, stats.Failed);
    }

    /// <summary>
    /// Phase 1: Download DRLZ CSV and create basic DrugReference entries.
    /// </summary>
    private async Task ImportDrlzToReferenceAsync(Stats stats, CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var drlz = scope.ServiceProvider.GetRequiredService<DrlzImporter>();

        // Check if we already have DRLZ data from today
        var todayStart = DateTime.UtcNow.Date;
        var hasRecentDrlz = await db.DrugReferences
            .AnyAsync(r => r.SourceUrl == "drlz-registry" && r.ScrapedAt >= todayStart, ct);

        if (hasRecentDrlz)
        {
            _logger.LogInformation("Phase 1: DRLZ data already imported today, skipping");
            return;
        }

        // Use DRLZ importer's CSV download, but save to DrugReference instead
        var progress = new ImportProgress { Source = "drlz-reference", Status = "running", StartedAt = DateTime.UtcNow };
        try
        {
            await drlz.ImportAsync(progress, ct);
            // Now copy any new DRLZ entries from Drugs → DrugReferences
            await SyncDrlzToDrugReferencesAsync(db, ct);
            stats.Drlz = progress.Added;
        }
        catch (OperationCanceledException) { throw; }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Phase 1: DRLZ import failed");
            stats.Failed++;
        }
    }

    /// <summary>
    /// Copies DRLZ-imported drugs into DrugReference table if not already present.
    /// </summary>
    private async Task SyncDrlzToDrugReferencesAsync(AppDbContext db, CancellationToken ct)
    {
        var drlzDrugs = await db.Drugs
            .Where(d => d.SourceUrl == "drlz-registry")
            .Select(d => new { d.Name, d.Inn, d.Manufacturer, d.Composition, d.Storage, d.Dispensing, d.Usage })
            .ToListAsync(ct);

        var existingNames = await db.DrugReferences
            .Select(r => r.NameNormalized)
            .ToListAsync(ct);
        var existingSet = new HashSet<string>(existingNames, StringComparer.OrdinalIgnoreCase);

        var toAdd = new List<DrugReference>();
        foreach (var d in drlzDrugs)
        {
            var normalized = d.Name.ToLowerInvariant().Trim();
            if (existingSet.Contains(normalized)) continue;

            toAdd.Add(new DrugReference
            {
                Name = d.Name,
                NameNormalized = normalized,
                Inn = d.Inn,
                Manufacturer = d.Manufacturer,
                Composition = d.Composition,
                Storage = d.Storage,
                Dispensing = d.Dispensing,
                Usage = d.Usage,
                SourceUrl = "drlz-registry",
                ScrapedAt = DateTime.UtcNow,
            });
            existingSet.Add(normalized);
        }

        if (toAdd.Count > 0)
        {
            db.DrugReferences.AddRange(toAdd);
            await db.SaveChangesAsync(ct);
            _logger.LogInformation("Synced {Count} DRLZ entries to DrugReference", toAdd.Count);
        }
    }

    /// <summary>
    /// Phase 2: Enrich DrugReference entries that have no composition via tabletki.ua search.
    /// </summary>
    private async Task EnrichFromTabletkiAsync(Stats stats, CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var scraper = scope.ServiceProvider.GetRequiredService<TabletkiScraper>();

        var toEnrich = await db.DrugReferences
            .Where(r => r.Composition == "" || r.Composition == null!)
            .OrderBy(r => r.Id)
            .Select(r => new { r.Id, r.Name })
            .Take(300) // batch per day
            .ToListAsync(ct);

        if (toEnrich.Count == 0)
        {
            _logger.LogInformation("Phase 2: no references need tabletki enrichment");
            return;
        }

        _logger.LogInformation("Phase 2: enriching {Count} references via tabletki.ua", toEnrich.Count);

        foreach (var entry in toEnrich)
        {
            ct.ThrowIfCancellationRequested();

            try
            {
                var scraped = await SearchTabletkiAsync(scraper, entry.Name, ct);
                if (scraped == null)
                {
                    stats.Skipped++;
                    continue;
                }

                var refEntry = await db.DrugReferences.FindAsync([entry.Id], ct);
                if (refEntry == null) continue;

                ApplyScrapedData(refEntry, scraped);
                refEntry.UpdatedAt = DateTime.UtcNow;
                await db.SaveChangesAsync(ct);
                stats.Tabletki++;

                await Task.Delay(1200, ct);
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Phase 2: failed for {Name}", entry.Name);
                stats.Failed++;
            }
        }
    }

    /// <summary>
    /// Phase 3: Enrich remaining empty references via compendium.com.ua.
    /// </summary>
    private async Task EnrichFromCompendiumAsync(Stats stats, CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var scraper = scope.ServiceProvider.GetRequiredService<CompendiumScraper>();

        var toEnrich = await db.DrugReferences
            .Where(r => r.Composition == "" || r.Composition == null!)
            .OrderBy(r => r.Id)
            .Select(r => new { r.Id, r.Name })
            .Take(200)
            .ToListAsync(ct);

        if (toEnrich.Count == 0)
        {
            _logger.LogInformation("Phase 3: no references need compendium enrichment");
            return;
        }

        _logger.LogInformation("Phase 3: enriching {Count} references via compendium", toEnrich.Count);

        foreach (var entry in toEnrich)
        {
            ct.ThrowIfCancellationRequested();

            try
            {
                var searchResults = await scraper.SearchAsync(entry.Name);
                if (searchResults.Count == 0)
                {
                    stats.Skipped++;
                    continue;
                }

                var bestMatch = searchResults.FirstOrDefault(r =>
                    r.Name.Contains(entry.Name, StringComparison.OrdinalIgnoreCase) ||
                    entry.Name.Contains(r.Name, StringComparison.OrdinalIgnoreCase));

                if (bestMatch == default) bestMatch = searchResults[0];

                var scraped = await scraper.ScrapeInstructionAsync(bestMatch.Url);
                if (scraped == null)
                {
                    stats.Skipped++;
                    continue;
                }

                var refEntry = await db.DrugReferences.FindAsync([entry.Id], ct);
                if (refEntry == null) continue;

                ApplyScrapedData(refEntry, scraped);
                refEntry.SourceUrl = bestMatch.Url;
                refEntry.UpdatedAt = DateTime.UtcNow;
                await db.SaveChangesAsync(ct);
                stats.Compendium++;

                await Task.Delay(1000, ct);
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Phase 3: failed for {Name}", entry.Name);
                stats.Failed++;
            }
        }
    }

    /// <summary>
    /// Phase 4: Refresh reference entries older than 30 days.
    /// </summary>
    private async Task RefreshStaleAsync(Stats stats, CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var tabletki = scope.ServiceProvider.GetRequiredService<TabletkiScraper>();

        var staleThreshold = DateTime.UtcNow.AddDays(-30);
        var stale = await db.DrugReferences
            .Where(r => r.Composition != "" && r.UpdatedAt < staleThreshold && r.SourceUrl.StartsWith("http"))
            .OrderBy(r => r.UpdatedAt)
            .Select(r => new { r.Id, r.Name, r.SourceUrl })
            .Take(100)
            .ToListAsync(ct);

        if (stale.Count == 0)
        {
            _logger.LogInformation("Phase 4: no stale references");
            return;
        }

        _logger.LogInformation("Phase 4: refreshing {Count} stale references", stale.Count);

        foreach (var entry in stale)
        {
            ct.ThrowIfCancellationRequested();

            try
            {
                Drug? scraped = null;
                if (entry.SourceUrl.Contains("tabletki.ua"))
                    scraped = await tabletki.ScrapeInstructionAsync(entry.SourceUrl, ct);
                else if (entry.SourceUrl.Contains("compendium.com.ua"))
                {
                    var comp = scope.ServiceProvider.GetRequiredService<CompendiumScraper>();
                    scraped = await comp.ScrapeInstructionAsync(entry.SourceUrl);
                }

                if (scraped == null)
                {
                    stats.Failed++;
                    continue;
                }

                var refEntry = await db.DrugReferences.FindAsync([entry.Id], ct);
                if (refEntry == null) continue;

                ApplyScrapedData(refEntry, scraped);
                refEntry.UpdatedAt = DateTime.UtcNow;
                await db.SaveChangesAsync(ct);
                stats.Refreshed++;

                await Task.Delay(1000, ct);
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Phase 4: failed to refresh {Name}", entry.Name);
                stats.Failed++;
            }
        }
    }

    /// <summary>
    /// Searches tabletki.ua by drug name, returns scraped Drug or null.
    /// </summary>
    private async Task<Drug?> SearchTabletkiAsync(TabletkiScraper scraper, string drugName, CancellationToken ct)
    {
        try
        {
            var encoded = System.Web.HttpUtility.UrlEncode(drugName);
            var searchUrl = $"https://tabletki.ua/uk/search/?q={encoded}";
            var html = await FetchWithCurlAsync(searchUrl);

            if (string.IsNullOrWhiteSpace(html))
                return null;

            var doc = new HtmlAgilityPack.HtmlDocument();
            doc.LoadHtml(html);

            var drugLinks = doc.DocumentNode.SelectNodes(
                "//a[contains(@href, '/uk/') and not(contains(@href, '/search/'))" +
                " and not(contains(@href, '/drugs/'))" +
                " and not(contains(@href, '/category/'))]");

            if (drugLinks == null || drugLinks.Count == 0)
                return null;

            string? bestUrl = null;
            var normalizedName = drugName.ToLowerInvariant().Trim();
            var words = normalizedName.Split([' ', '-'], StringSplitOptions.RemoveEmptyEntries);
            var firstWord = words.Length > 0 ? words[0] : normalizedName;

            foreach (var link in drugLinks)
            {
                var href = link.GetAttributeValue("href", "");
                var text = System.Web.HttpUtility.HtmlDecode(link.InnerText).Trim();

                if (string.IsNullOrWhiteSpace(text) || string.IsNullOrWhiteSpace(href))
                    continue;
                if (text.Length < 2 || text.Length > 200)
                    continue;

                var normalizedText = text.ToLowerInvariant();

                if (normalizedText.Contains(normalizedName) || normalizedName.Contains(normalizedText))
                {
                    bestUrl = href.StartsWith("http") ? href : $"https://tabletki.ua{href}";
                    break;
                }

                if (firstWord.Length >= 3 && normalizedText.StartsWith(firstWord))
                {
                    bestUrl ??= href.StartsWith("http") ? href : $"https://tabletki.ua{href}";
                }
            }

            if (bestUrl == null) return null;
            return await scraper.ScrapeInstructionAsync(bestUrl, ct);
        }
        catch (OperationCanceledException) { throw; }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "tabletki.ua search failed for: {Name}", drugName);
            return null;
        }
    }

    /// <summary>
    /// Copies scraped Drug data into a DrugReference entry.
    /// </summary>
    private static void ApplyScrapedData(DrugReference refEntry, Drug scraped)
    {
        if (!string.IsNullOrWhiteSpace(scraped.Composition))
            refEntry.Composition = scraped.Composition;
        if (!string.IsNullOrWhiteSpace(scraped.Indications))
            refEntry.Indications = scraped.Indications;
        if (!string.IsNullOrWhiteSpace(scraped.Contraindications))
            refEntry.Contraindications = scraped.Contraindications;
        if (!string.IsNullOrWhiteSpace(scraped.Usage))
            refEntry.Usage = scraped.Usage;
        if (!string.IsNullOrWhiteSpace(scraped.SideEffects))
            refEntry.SideEffects = scraped.SideEffects;
        if (!string.IsNullOrWhiteSpace(scraped.Interactions))
            refEntry.Interactions = scraped.Interactions;
        if (!string.IsNullOrWhiteSpace(scraped.Overdose))
            refEntry.Overdose = scraped.Overdose;
        if (!string.IsNullOrWhiteSpace(scraped.Storage))
            refEntry.Storage = scraped.Storage;
        if (!string.IsNullOrWhiteSpace(scraped.Dispensing))
            refEntry.Dispensing = scraped.Dispensing;
        if (!string.IsNullOrWhiteSpace(scraped.Inn))
            refEntry.Inn = scraped.Inn;
        if (!string.IsNullOrWhiteSpace(scraped.Manufacturer))
            refEntry.Manufacturer = scraped.Manufacturer;
        if (!string.IsNullOrWhiteSpace(scraped.SourceUrl) && scraped.SourceUrl.StartsWith("http"))
            refEntry.SourceUrl = scraped.SourceUrl;

        if (scraped.ActiveSubstances.Count > 0)
        {
            refEntry.ActiveSubstancesJson = JsonSerializer.Serialize(
                scraped.ActiveSubstances.Select(s => new { s.NameUa, s.NameLat, s.Concentration }));
        }
        if (scraped.InteractionEntries.Count > 0)
        {
            refEntry.InteractionEntriesJson = JsonSerializer.Serialize(
                scraped.InteractionEntries.Select(i => new { i.SubstanceName, i.Type, i.Quote }));
        }
        if (scraped.ContraindicationKeywords.Count > 0)
            refEntry.ContraindicationKeywords = scraped.ContraindicationKeywords;
        if (scraped.SideEffectKeywords.Count > 0)
            refEntry.SideEffectKeywords = scraped.SideEffectKeywords;
        if (scraped.OverdoseKeywords.Count > 0)
            refEntry.OverdoseKeywords = scraped.OverdoseKeywords;
    }

    private static async Task<string> FetchWithCurlAsync(string url)
    {
        using var process = new System.Diagnostics.Process();
        process.StartInfo = new System.Diagnostics.ProcessStartInfo
        {
            FileName = "curl",
            Arguments = $"-s -L --max-time 15 " +
                $"-H \"User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36\" " +
                $"-H \"Accept-Language: uk-UA,uk;q=0.9\" " +
                $"-H \"Accept: text/html,application/xhtml+xml\" " +
                $"\"{url}\"",
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true,
        };

        process.Start();
        var html = await process.StandardOutput.ReadToEndAsync();
        await process.WaitForExitAsync();

        if (process.ExitCode != 0 || string.IsNullOrWhiteSpace(html))
        {
            var error = await process.StandardError.ReadToEndAsync();
            throw new HttpRequestException($"curl failed (exit {process.ExitCode}): {error}");
        }

        return html;
    }

    private class Stats
    {
        public int Drlz;
        public int Tabletki;
        public int Compendium;
        public int Refreshed;
        public int Skipped;
        public int Failed;
    }
}
