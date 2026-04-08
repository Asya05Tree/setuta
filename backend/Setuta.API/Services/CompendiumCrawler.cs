using System.Web;
using HtmlAgilityPack;
using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;
using Setuta.API.Models;

namespace Setuta.API.Services;

/// <summary>
/// Crawls the entire compendium.com.ua catalog by iterating through
/// alphabetical search pages (А-Я, A-Z) and scraping each drug found.
/// </summary>
public class CompendiumCrawler
{
    private readonly CompendiumScraper _scraper;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly HttpClient _http;
    private readonly ILogger<CompendiumCrawler> _logger;
    private const string BaseUrl = "https://compendium.com.ua";

    // Ukrainian + Latin letters for comprehensive search
    private static readonly string[] SearchLetters =
    [
        "А", "Б", "В", "Г", "Ґ", "Д", "Е", "Є", "Ж", "З", "И", "І", "Ї", "Й",
        "К", "Л", "М", "Н", "О", "П", "Р", "С", "Т", "У", "Ф", "Х", "Ц", "Ч",
        "Ш", "Щ", "Ю", "Я",
        "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M",
        "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"
    ];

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
    /// Discovers all drug URLs from compendium by searching each letter.
    /// Returns unique (name, url) pairs.
    /// </summary>
    public async Task<List<(string Name, string Url)>> DiscoverAllDrugsAsync(
        ImportProgress progress, CancellationToken ct = default)
    {
        var allDrugs = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

        foreach (var letter in SearchLetters)
        {
            ct.ThrowIfCancellationRequested();
            progress.CurrentItem = $"Пошук: {letter}...";

            try
            {
                var results = await DiscoverByLetterAsync(letter, ct);
                foreach (var (name, url) in results)
                {
                    if (!allDrugs.ContainsKey(url))
                        allDrugs[url] = name;
                }

                _logger.LogInformation("Letter '{Letter}': found {Count} drugs (total unique: {Total})",
                    letter, results.Count, allDrugs.Count);

                // Respectful delay between searches
                await Task.Delay(500, ct);
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to search letter '{Letter}'", letter);
            }
        }

        progress.TotalDiscovered = allDrugs.Count;
        return allDrugs.Select(kv => (kv.Value, kv.Key)).ToList();
    }

    private async Task<List<(string Name, string Url)>> DiscoverByLetterAsync(
        string letter, CancellationToken ct)
    {
        var results = new List<(string, string)>();
        var pageNum = 0;
        var hasMore = true;

        while (hasMore)
        {
            ct.ThrowIfCancellationRequested();

            var url = $"{BaseUrl}/info/search_result_all/search_result_all.html"
                + $"?pn={HttpUtility.UrlEncode(letter)}&pg={pageNum}";

            try
            {
                var html = await FetchWithCurlAsync(url);
                var doc = new HtmlDocument();
                doc.LoadHtml(html);

                var links = doc.DocumentNode.SelectNodes("//a[contains(@href, '/info/') or contains(@href, '/dec/')]");
                if (links == null || links.Count == 0)
                {
                    hasMore = false;
                    continue;
                }

                var foundOnPage = 0;
                foreach (var link in links)
                {
                    var href = link.GetAttributeValue("href", "");
                    var name = HtmlEntity.DeEntitize(link.InnerText).Trim();
                    if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(href)) continue;
                    if (href.Contains("search_result")) continue;

                    var fullUrl = href.StartsWith("http") ? href : $"{BaseUrl}{href}";
                    results.Add((name, fullUrl));
                    foundOnPage++;
                }

                // If we found fewer links than expected, no more pages
                hasMore = foundOnPage >= 20;
                pageNum++;

                await Task.Delay(300, ct);
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed page {Page} for letter '{Letter}'", pageNum, letter);
                hasMore = false;
            }
        }

        return results;
    }

    /// <summary>
    /// Crawls all discovered drugs from compendium, scraping and saving each one.
    /// Uses a new DB scope per drug to avoid long-lived contexts.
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

            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

                // Check if already in DB (by URL or name)
                var exists = await db.Drugs.AnyAsync(
                    d => d.SourceUrl == url || EF.Functions.ILike(d.Name, name), ct);

                if (exists)
                {
                    progress.Skipped++;
                    progress.Processed++;
                    continue;
                }

                var drug = await _scraper.ScrapeInstructionAsync(url);
                if (drug == null)
                {
                    progress.Failed++;
                    progress.Processed++;
                    continue;
                }

                // Double-check after scraping (name might differ slightly)
                var existsByScrapedName = await db.Drugs.AnyAsync(
                    d => EF.Functions.ILike(d.Name, drug.Name), ct);
                if (existsByScrapedName)
                {
                    progress.Skipped++;
                    progress.Processed++;
                    continue;
                }

                db.Drugs.Add(drug);
                await db.SaveChangesAsync(ct);
                progress.Added++;
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to scrape/save: {Name} ({Url})", name, url);
                progress.Failed++;
            }

            progress.Processed++;

            // Respectful delay — don't overload the source
            await Task.Delay(800, ct);
        }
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
