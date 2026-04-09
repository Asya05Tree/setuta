using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;
using Setuta.API.Models;

namespace Setuta.API.Services;

/// <summary>
/// Background service that keeps the per-source DrugReference catalogs fresh.
/// Runs the same DRLZ → Compendium → Tabletki pipeline as the manual import,
/// but on a daily schedule and only when the data is older than the refresh window.
///
/// Each source writes into its own slice of DrugReferences (tagged by Source),
/// so partial failures don't taint other sources. Canonical merging into the
/// user-facing Drug table happens lazily in DrugService when a user searches.
/// </summary>
public class DailyEnrichmentService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<DailyEnrichmentService> _logger;
    private static readonly TimeSpan Interval = TimeSpan.FromHours(24);
    private static readonly TimeSpan RefreshWindow = TimeSpan.FromDays(1);

    public DailyEnrichmentService(IServiceScopeFactory scopeFactory, ILogger<DailyEnrichmentService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("Reference DB service registered. First run in 2 minutes.");
        await Task.Delay(TimeSpan.FromMinutes(2), stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                _logger.LogInformation("=== Reference DB daily update started ===");
                await RunDailyAsync(stoppingToken);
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

    private async Task RunDailyAsync(CancellationToken ct)
    {
        await RunSourceIfStaleAsync("drlz", async () =>
        {
            using var scope = _scopeFactory.CreateScope();
            var drlz = scope.ServiceProvider.GetRequiredService<DrlzImporter>();
            var progress = new ImportProgress { Source = "drlz", Status = "running", StartedAt = DateTime.UtcNow };
            await drlz.ImportAsync(progress, ct);
            return progress;
        }, ct);

        await RunSourceIfStaleAsync("compendium", async () =>
        {
            using var scope = _scopeFactory.CreateScope();
            var crawler = scope.ServiceProvider.GetRequiredService<CompendiumCrawler>();
            var progress = new ImportProgress { Source = "compendium", Status = "running", StartedAt = DateTime.UtcNow };
            var discovered = await crawler.DiscoverAllDrugsAsync(progress, ct);
            await crawler.CrawlAndSaveAllAsync(discovered, progress, ct);
            return progress;
        }, ct);

        await RunSourceIfStaleAsync("tabletki", async () =>
        {
            using var scope = _scopeFactory.CreateScope();
            var tabletki = scope.ServiceProvider.GetRequiredService<TabletkiScraper>();
            var progress = new ImportProgress { Source = "tabletki", Status = "running", StartedAt = DateTime.UtcNow };
            var discovered = await tabletki.DiscoverAllDrugsAsync(progress, ct);
            await tabletki.CrawlAndSaveAllAsync(discovered, progress, ct);
            return progress;
        }, ct);
    }

    /// <summary>
    /// Runs the import for a given source, but only if no rows from that source were
    /// scraped within the last RefreshWindow. This makes the daily job idempotent.
    /// </summary>
    private async Task RunSourceIfStaleAsync(string source, Func<Task<ImportProgress>> runImport, CancellationToken ct)
    {
        ct.ThrowIfCancellationRequested();

        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var threshold = DateTime.UtcNow - RefreshWindow;
        var hasRecent = await db.DrugReferences.AnyAsync(
            r => r.Source == source && r.ScrapedAt >= threshold, ct);

        if (hasRecent)
        {
            _logger.LogInformation("Source '{Source}' has recent data, skipping daily run", source);
            return;
        }

        _logger.LogInformation("Source '{Source}': starting daily import", source);
        try
        {
            var progress = await runImport();
            _logger.LogInformation(
                "Source '{Source}' done: added={Added}, skipped={Skipped}, failed={Failed}",
                source, progress.Added, progress.Skipped, progress.Failed);
        }
        catch (OperationCanceledException) { throw; }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Source '{Source}' import failed", source);
        }
    }
}
