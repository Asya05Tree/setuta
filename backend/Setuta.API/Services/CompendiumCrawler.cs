using System.Web;
using HtmlAgilityPack;
using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;
using Setuta.API.Models;

namespace Setuta.API.Services;

/// <summary>
/// Crawls the entire compendium.com.ua catalog using its sitemap (sitemap-references-uk.xml),
/// which contains canonical /dec/{id}/ URLs for ~33k drug pages.
/// </summary>
public class CompendiumCrawler
{
    private readonly CompendiumScraper _scraper;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly HttpClient _http;
    private readonly ILogger<CompendiumCrawler> _logger;
    private const string BaseUrl = "https://compendium.com.ua";
    private const string ReferencesSitemapUrl = "https://compendium.com.ua/sitemap/sitemap-references-uk.xml";

    public CompendiumCrawler(
        CompendiumScraper scraper,
        IServiceScopeFactory scopeFactory,
        HttpClient http,
        ILogger<CompendiumCrawler> logger)
    {
        _scraper = scraper;
        _scopeFactory = scopeFactory;
        _http = http;
        _logger = logger;
        _http.DefaultRequestHeaders.Add("User-Agent",
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36");
        _http.DefaultRequestHeaders.Add("Accept-Language", "uk-UA,uk;q=0.9");
    }

    /// <summary>
    /// Discovers all drug URLs from compendium by reading its sitemap.
    /// The trade-name is unknown at this point — it'll be picked up by ScrapeInstructionAsync.
    /// We deduplicate via NormalizeDecUrl so /dec/{id}/{formId}/ collapses to /dec/{id}/.
    /// </summary>
    public async Task<List<(string Name, string Url)>> DiscoverAllDrugsAsync(
        ImportProgress progress, CancellationToken ct = default)
    {
        progress.CurrentItem = "compendium.com.ua: завантаження sitemap...";
        var allDrugs = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

        try
        {
            var xml = await FetchWithCurlAsync(ReferencesSitemapUrl);
            var locMatches = System.Text.RegularExpressions.Regex.Matches(xml, @"<loc>([^<]+)</loc>");

            foreach (System.Text.RegularExpressions.Match m in locMatches)
            {
                ct.ThrowIfCancellationRequested();
                var rawUrl = HtmlEntity.DeEntitize(m.Groups[1].Value).Trim();
                if (string.IsNullOrEmpty(rawUrl)) continue;
                if (!rawUrl.Contains("/dec/", StringComparison.OrdinalIgnoreCase)) continue;

                var canonical = NormalizeDecUrl(rawUrl);
                if (allDrugs.ContainsKey(canonical)) continue;

                // Placeholder name from URL — real name comes from the scraped page
                allDrugs[canonical] = "";
            }

            _logger.LogInformation("compendium.com.ua sitemap: discovered {Count} unique /dec/ pages", allDrugs.Count);
        }
        catch (OperationCanceledException) { throw; }
        catch (Exception ex)
        {
            _logger.LogError(ex, "compendium.com.ua: failed to fetch sitemap {Url}", ReferencesSitemapUrl);
        }

        progress.TotalDiscovered = allDrugs.Count;
        return allDrugs.Select(kv => (kv.Value, kv.Key)).ToList();
    }

    /// <summary>
    /// Crawls all discovered drugs from compendium, scraping and saving each one
    /// into DrugReferences with Source="compendium". Dedup is performed only within
    /// Source="compendium" — DRLZ/Tabletki rows with the same name are unaffected.
    /// </summary>
    public async Task CrawlAndSaveAllAsync(
        List<(string Name, string Url)> drugs,
        ImportProgress progress,
        CancellationToken ct = default)
    {
        foreach (var (name, url) in drugs)
        {
            ct.ThrowIfCancellationRequested();
            progress.CurrentItem = name;

            var canonicalUrl = NormalizeDecUrl(url);

            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

                // Dedup ONLY against existing compendium rows: same canonical URL
                // OR same normalized name within Source="compendium".
                var preKey = NameNormalizer.Normalize(name);
                var exists = await db.DrugReferences.AnyAsync(
                    r => r.Source == "compendium" &&
                         (r.SourceUrl == canonicalUrl ||
                          (preKey != "" && r.NameNormalized == preKey)),
                    ct);

                if (exists)
                {
                    progress.Skipped++;
                    progress.Processed++;
                    continue;
                }

                var drug = await _scraper.ScrapeInstructionAsync(canonicalUrl);
                if (drug == null)
                {
                    progress.Failed++;
                    progress.Processed++;
                    continue;
                }

                // Re-check using the scraped name (more accurate than the link text)
                var key = NameNormalizer.Normalize(drug.Name);
                if (string.IsNullOrEmpty(key))
                {
                    progress.Skipped++;
                    progress.Processed++;
                    continue;
                }

                var existsByKey = await db.DrugReferences.AnyAsync(
                    r => r.Source == "compendium" && r.NameNormalized == key, ct);
                if (existsByKey)
                {
                    progress.Skipped++;
                    progress.Processed++;
                    continue;
                }

                var refEntry = DrugReference.FromScrapedDrug(drug, "compendium", key, canonicalUrl);
                db.DrugReferences.Add(refEntry);
                await db.SaveChangesAsync(ct);
                progress.Added++;
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to scrape/save: {Name} ({Url})", name, canonicalUrl);
                progress.Failed++;
            }

            progress.Processed++;

            // Respectful delay — don't overload the source
            await Task.Delay(800, ct);
        }
    }

    /// <summary>
    /// Strips the trailing form-id segment from compendium /dec/ URLs so that
    /// /dec/{drugId}/{formId}/ collapses to /dec/{drugId}/. This prevents the same
    /// drug from being discovered twice (once via the parent card, once via a form page).
    /// Other URL shapes pass through unchanged.
    /// </summary>
    public static string NormalizeDecUrl(string url)
    {
        // Match: https://compendium.com.ua/dec/{drugId}/{formId}/...
        var match = System.Text.RegularExpressions.Regex.Match(
            url, @"^(https?://compendium\.com\.ua/dec/\d+/)\d+/?");
        return match.Success ? match.Groups[1].Value : url;
    }

    /// <summary>
    /// Fetches HTML using curl to bypass TLS fingerprint detection.
    /// </summary>
    private static async Task<string> FetchWithCurlAsync(string url)
    {
        using var process = new System.Diagnostics.Process();
        process.StartInfo = new System.Diagnostics.ProcessStartInfo
        {
            FileName = "curl",
            Arguments = $"-s -L --max-time 15 -H \"User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36\" -H \"Accept-Language: uk-UA,uk;q=0.9\" -H \"Accept: text/html,application/xhtml+xml\" \"{url}\"",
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
}
