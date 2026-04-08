using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;
using Setuta.API.Models;

namespace Setuta.API.Services;

/// <summary>
/// Imports drugs from specific URLs (like those in links.txt).
/// Classifies URLs by source (compendium, tabletki, drlz) and delegates to the right scraper.
/// </summary>
public class LinkImportService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<LinkImportService> _logger;

    public LinkImportService(IServiceScopeFactory scopeFactory, ILogger<LinkImportService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    /// <summary>
    /// Import drugs from a list of URLs. Each URL is classified and scraped by the appropriate service.
    /// </summary>
    public async Task<LinkImportResult> ImportFromUrlsAsync(List<string> urls, CancellationToken ct = default)
    {
        var result = new LinkImportResult();

        foreach (var url in urls)
        {
            ct.ThrowIfCancellationRequested();
            var trimmedUrl = url.Trim();
            if (string.IsNullOrWhiteSpace(trimmedUrl)) continue;

            try
            {
                var source = ClassifyUrl(trimmedUrl);
                _logger.LogInformation("Processing URL ({Source}): {Url}", source, trimmedUrl);

                switch (source)
                {
                    case "compendium":
                        await ImportFromCompendiumAsync(trimmedUrl, result, ct);
                        break;
                    case "tabletki":
                        await ImportFromTabletkiAsync(trimmedUrl, result, ct);
                        break;
                    case "tabletki-category":
                        await ImportFromTabletkiCategoryAsync(trimmedUrl, result, ct);
                        break;
                    case "drlz":
                        // DRLZ HTML pages can't be reliably scraped from cloud — log for manual handling
                        result.Skipped.Add(new LinkResult(trimmedUrl, "DRLZ HTML сторінки потребують ручного імпорту або CSV"));
                        break;
                    default:
                        result.Skipped.Add(new LinkResult(trimmedUrl, $"Невідоме джерело: {source}"));
                        break;
                }
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to import from URL: {Url}", trimmedUrl);
                result.Failed.Add(new LinkResult(trimmedUrl, ex.Message));
            }
        }

        return result;
    }

    private async Task ImportFromCompendiumAsync(string url, LinkImportResult result, CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var scraper = scope.ServiceProvider.GetRequiredService<CompendiumScraper>();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var drug = await scraper.ScrapeInstructionAsync(url);
        if (drug == null)
        {
            result.Failed.Add(new LinkResult(url, "Не вдалося отримати дані зі сторінки"));
            return;
        }

        // Check if already exists
        var exists = await db.Drugs.AnyAsync(
            d => EF.Functions.ILike(d.Name, drug.Name), ct);
        if (exists)
        {
            result.Skipped.Add(new LinkResult(url, $"Вже існує: {drug.Name}"));
            return;
        }

        db.Drugs.Add(drug);
        await db.SaveChangesAsync(ct);
        result.Imported.Add(new LinkResult(url, drug.Name));
    }

    private async Task ImportFromTabletkiAsync(string url, LinkImportResult result, CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var scraper = scope.ServiceProvider.GetRequiredService<TabletkiScraper>();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var drug = await scraper.ScrapeInstructionAsync(url, ct);
        if (drug == null)
        {
            result.Failed.Add(new LinkResult(url, "Не вдалося отримати дані зі сторінки"));
            return;
        }

        var exists = await db.Drugs.AnyAsync(
            d => EF.Functions.ILike(d.Name, drug.Name), ct);
        if (exists)
        {
            result.Skipped.Add(new LinkResult(url, $"Вже існує: {drug.Name}"));
            return;
        }

        db.Drugs.Add(drug);
        await db.SaveChangesAsync(ct);
        result.Imported.Add(new LinkResult(url, drug.Name));
    }

    private async Task ImportFromTabletkiCategoryAsync(string url, LinkImportResult result, CancellationToken ct)
    {
        // Category pages no longer have a separate discovery method — import directly as a product page
        await ImportFromTabletkiAsync(url, result, ct);
    }

    private static string ClassifyUrl(string url)
    {
        var lower = url.ToLowerInvariant();

        if (lower.Contains("compendium.com.ua"))
            return "compendium";
        if (lower.Contains("tabletki.ua"))
        {
            // Category pages like /uk/category/2510/mykolaiv/
            if (lower.Contains("/category/"))
                return "tabletki-category";
            return "tabletki";
        }
        if (lower.Contains("drlz.com.ua"))
            return "drlz";

        return "unknown";
    }
}

public class LinkImportResult
{
    public List<LinkResult> Imported { get; set; } = [];
    public List<LinkResult> Skipped { get; set; } = [];
    public List<LinkResult> Failed { get; set; } = [];
    public int TotalImported => Imported.Count;
    public int TotalSkipped => Skipped.Count;
    public int TotalFailed => Failed.Count;
}

public record LinkResult(string Url, string Detail);
