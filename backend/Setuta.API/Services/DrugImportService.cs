using System.Collections.Concurrent;
using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;
using Setuta.API.Models;

namespace Setuta.API.Services;

/// <summary>
/// Orchestrates bulk drug import from multiple sources.
/// Runs imports as background tasks with progress tracking.
/// Registered as singleton — resolves scoped/transient services via IServiceScopeFactory.
/// </summary>
public class DrugImportService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<DrugImportService> _logger;

    // Track active import operations
    private static readonly ConcurrentDictionary<string, ImportProgress> _activeImports = new();
    private static readonly ConcurrentDictionary<string, CancellationTokenSource> _cancellationTokens = new();

    public DrugImportService(IServiceScopeFactory scopeFactory, ILogger<DrugImportService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    /// <summary>
    /// Starts a full import from all sources. Runs in background.
    /// Order: DRLZ (base registry) → Compendium (full instructions) → Tabletki (additional data).
    /// </summary>
    public string StartFullImport()
    {
        var importId = $"full-{DateTime.UtcNow:yyyyMMdd-HHmmss}";

        if (_activeImports.Values.Any(p => p.Status == "running"))
            return "already-running";

        var progress = new ImportProgress
        {
            Source = "all",
            Status = "running",
            StartedAt = DateTime.UtcNow,
        };
        _activeImports[importId] = progress;

        var cts = new CancellationTokenSource();
        _cancellationTokens[importId] = cts;

        _ = Task.Run(async () =>
        {
            // Create a long-lived scope for the entire import operation
            using var scope = _scopeFactory.CreateScope();
            var compendiumCrawler = scope.ServiceProvider.GetRequiredService<CompendiumCrawler>();
            var tabletkiScraper = scope.ServiceProvider.GetRequiredService<TabletkiScraper>();
            var drlzImporter = scope.ServiceProvider.GetRequiredService<DrlzImporter>();

            try
            {
                // Phase 1: DRLZ registry (fast, creates base entries)
                _logger.LogInformation("=== Phase 1: DRLZ Registry Import ===");
                progress.CurrentItem = "Фаза 1: Державний реєстр (DRLZ)...";
                var drlzProgress = new ImportProgress { Source = "drlz", Status = "running", StartedAt = DateTime.UtcNow };
                _activeImports[$"{importId}-drlz"] = drlzProgress;

                try
                {
                    await drlzImporter.ImportAsync(drlzProgress, cts.Token);
                    drlzProgress.Status = "completed";
                    drlzProgress.CompletedAt = DateTime.UtcNow;
                    await ExportSourceToFileAsync("drlz");
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    _logger.LogWarning(ex, "DRLZ import failed, continuing with other sources");
                    drlzProgress.Status = "failed";
                    drlzProgress.Error = ex.Message;
                }

                // Phase 2: Compendium (full instructions)
                _logger.LogInformation("=== Phase 2: Compendium.com.ua Import ===");
                progress.CurrentItem = "Фаза 2: Compendium.com.ua...";
                var compProgress = new ImportProgress { Source = "compendium", Status = "running", StartedAt = DateTime.UtcNow };
                _activeImports[$"{importId}-compendium"] = compProgress;

                try
                {
                    var compDrugs = await compendiumCrawler.DiscoverAllDrugsAsync(compProgress, cts.Token);
                    await compendiumCrawler.CrawlAndSaveAllAsync(compDrugs, compProgress, cts.Token);
                    compProgress.Status = "completed";
                    compProgress.CompletedAt = DateTime.UtcNow;
                    await ExportSourceToFileAsync("compendium");
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    _logger.LogWarning(ex, "Compendium import failed, continuing");
                    compProgress.Status = "failed";
                    compProgress.Error = ex.Message;
                }

                // Phase 3: Tabletki.ua (additional drugs + data enrichment)
                _logger.LogInformation("=== Phase 3: Tabletki.ua Import ===");
                progress.CurrentItem = "Фаза 3: Tabletki.ua...";
                var tabletkiProgress = new ImportProgress { Source = "tabletki", Status = "running", StartedAt = DateTime.UtcNow };
                _activeImports[$"{importId}-tabletki"] = tabletkiProgress;

                try
                {
                    var tabletkiDrugs = await tabletkiScraper.DiscoverAllDrugsAsync(tabletkiProgress, cts.Token);
                    await tabletkiScraper.CrawlAndSaveAllAsync(tabletkiDrugs, tabletkiProgress, cts.Token);
                    tabletkiProgress.Status = "completed";
                    tabletkiProgress.CompletedAt = DateTime.UtcNow;
                    await ExportSourceToFileAsync("tabletki");
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    _logger.LogWarning(ex, "Tabletki import failed");
                    tabletkiProgress.Status = "failed";
                    tabletkiProgress.Error = ex.Message;
                }

                // Phase 4 (canonical merge) is no longer needed: DrugService now
                // materializes canonical Drug rows lazily on first search by grouping
                // DrugReferences by NormalizedName across all sources.

                // Done
                progress.Status = "completed";
                progress.CompletedAt = DateTime.UtcNow;

                using var dbScope = _scopeFactory.CreateScope();
                var db = dbScope.ServiceProvider.GetRequiredService<AppDbContext>();
                var refCount = await db.DrugReferences.CountAsync();
                var bySource = await db.DrugReferences
                    .GroupBy(r => r.Source)
                    .Select(g => new { g.Key, Count = g.Count() })
                    .ToListAsync();
                _logger.LogInformation(
                    "=== Import complete! Total reference rows: {Count}. By source: {Breakdown} ===",
                    refCount,
                    string.Join(", ", bySource.Select(b => $"{b.Key}={b.Count}")));
            }
            catch (OperationCanceledException)
            {
                progress.Status = "cancelled";
                progress.CompletedAt = DateTime.UtcNow;
                _logger.LogInformation("Import cancelled");
            }
            catch (Exception ex)
            {
                progress.Status = "failed";
                progress.Error = ex.Message;
                progress.CompletedAt = DateTime.UtcNow;
                _logger.LogError(ex, "Full import failed");
            }
        }, cts.Token);

        return importId;
    }

    /// <summary>
    /// Starts import from a single source.
    /// </summary>
    public string StartSourceImport(string source)
    {
        var importId = $"{source}-{DateTime.UtcNow:yyyyMMdd-HHmmss}";

        if (_activeImports.Values.Any(p => p.Status == "running"))
            return "already-running";

        var progress = new ImportProgress
        {
            Source = source,
            Status = "running",
            StartedAt = DateTime.UtcNow,
        };
        _activeImports[importId] = progress;

        var cts = new CancellationTokenSource();
        _cancellationTokens[importId] = cts;

        _ = Task.Run(async () =>
        {
            using var scope = _scopeFactory.CreateScope();

            try
            {
                switch (source)
                {
                    case "compendium":
                        var crawler = scope.ServiceProvider.GetRequiredService<CompendiumCrawler>();
                        var compDrugs = await crawler.DiscoverAllDrugsAsync(progress, cts.Token);
                        await crawler.CrawlAndSaveAllAsync(compDrugs, progress, cts.Token);
                        break;

                    case "tabletki":
                        var tabletki = scope.ServiceProvider.GetRequiredService<TabletkiScraper>();
                        var tDrugs = await tabletki.DiscoverAllDrugsAsync(progress, cts.Token);
                        await tabletki.CrawlAndSaveAllAsync(tDrugs, progress, cts.Token);
                        break;

                    case "drlz":
                        var drlz = scope.ServiceProvider.GetRequiredService<DrlzImporter>();
                        await drlz.ImportAsync(progress, cts.Token);
                        break;

                    default:
                        progress.Error = $"Невідоме джерело: {source}";
                        progress.Status = "failed";
                        return;
                }

                progress.Status = "completed";
                progress.CompletedAt = DateTime.UtcNow;
                await ExportSourceToFileAsync(source);
            }
            catch (OperationCanceledException)
            {
                progress.Status = "cancelled";
                progress.CompletedAt = DateTime.UtcNow;
            }
            catch (Exception ex)
            {
                progress.Status = "failed";
                progress.Error = ex.Message;
                progress.CompletedAt = DateTime.UtcNow;
                _logger.LogError(ex, "Import from {Source} failed", source);
            }
        }, cts.Token);

        return importId;
    }

    /// <summary>
    /// Auto-init import: DRLZ + Compendium only (no Tabletki).
    /// After import completes, bulk-materializes into the canonical Drugs table.
    /// Called at startup when DrugReferences is empty.
    /// </summary>
    public string StartAutoInitImport()
    {
        var importId = $"auto-init-{DateTime.UtcNow:yyyyMMdd-HHmmss}";

        if (_activeImports.Values.Any(p => p.Status == "running"))
            return "already-running";

        var progress = new ImportProgress
        {
            Source = "auto-init (drlz + compendium)",
            Status = "running",
            StartedAt = DateTime.UtcNow,
        };
        _activeImports[importId] = progress;

        var cts = new CancellationTokenSource();
        _cancellationTokens[importId] = cts;

        _ = Task.Run(async () =>
        {
            using var scope = _scopeFactory.CreateScope();
            var compendiumCrawler = scope.ServiceProvider.GetRequiredService<CompendiumCrawler>();
            var drlzImporter = scope.ServiceProvider.GetRequiredService<DrlzImporter>();

            try
            {
                // Phase 1: DRLZ registry (fast — CSV download + parse)
                _logger.LogInformation("=== Auto-init Phase 1: DRLZ Registry ===");
                progress.CurrentItem = "Фаза 1: Державний реєстр (DRLZ)...";
                var drlzProgress = new ImportProgress { Source = "drlz", Status = "running", StartedAt = DateTime.UtcNow };
                _activeImports[$"{importId}-drlz"] = drlzProgress;

                try
                {
                    await drlzImporter.ImportAsync(drlzProgress, cts.Token);
                    drlzProgress.Status = "completed";
                    drlzProgress.CompletedAt = DateTime.UtcNow;
                    await ExportSourceToFileAsync("drlz");
                    _logger.LogInformation("DRLZ import done: added {Added}", drlzProgress.Added);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    _logger.LogWarning(ex, "DRLZ auto-init import failed, continuing with Compendium");
                    drlzProgress.Status = "failed";
                    drlzProgress.Error = ex.Message;
                }

                // Bulk-materialize after DRLZ so Drugs table has data immediately
                try
                {
                    _logger.LogInformation("=== Auto-init: materializing DRLZ into Drugs ===");
                    progress.CurrentItem = "Копіювання DRLZ даних в основну БД...";
                    using var matScope = _scopeFactory.CreateScope();
                    var drugService = matScope.ServiceProvider.GetRequiredService<DrugService>();
                    var created = await drugService.BulkMaterializeAsync(cts.Token);
                    _logger.LogInformation("Materialized {Count} drugs from DRLZ references", created);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    _logger.LogWarning(ex, "Bulk materialize after DRLZ failed (non-critical)");
                }

                // Phase 2: Compendium (slow — scraping ~33k pages)
                _logger.LogInformation("=== Auto-init Phase 2: Compendium ===");
                progress.CurrentItem = "Фаза 2: Compendium.com.ua...";
                var compProgress = new ImportProgress { Source = "compendium", Status = "running", StartedAt = DateTime.UtcNow };
                _activeImports[$"{importId}-compendium"] = compProgress;

                try
                {
                    var compDrugs = await compendiumCrawler.DiscoverAllDrugsAsync(compProgress, cts.Token);
                    await compendiumCrawler.CrawlAndSaveAllAsync(compDrugs, compProgress, cts.Token);
                    compProgress.Status = "completed";
                    compProgress.CompletedAt = DateTime.UtcNow;
                    await ExportSourceToFileAsync("compendium");
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    _logger.LogWarning(ex, "Compendium auto-init import failed");
                    compProgress.Status = "failed";
                    compProgress.Error = ex.Message;
                }

                // Final materialize — merge Compendium data into Drugs
                try
                {
                    _logger.LogInformation("=== Auto-init: final materialize ===");
                    progress.CurrentItem = "Фінальне копіювання в основну БД...";
                    using var matScope2 = _scopeFactory.CreateScope();
                    var drugService2 = matScope2.ServiceProvider.GetRequiredService<DrugService>();
                    var created2 = await drugService2.BulkMaterializeAsync(cts.Token);
                    _logger.LogInformation("Final materialize: {Count} new drugs added", created2);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    _logger.LogWarning(ex, "Final bulk materialize failed (non-critical)");
                }

                progress.Status = "completed";
                progress.CompletedAt = DateTime.UtcNow;

                using var dbScope = _scopeFactory.CreateScope();
                var db = dbScope.ServiceProvider.GetRequiredService<AppDbContext>();
                var refCount = await db.DrugReferences.CountAsync();
                var drugCount = await db.Drugs.CountAsync();
                _logger.LogInformation(
                    "=== Auto-init complete! References: {RefCount}, Drugs: {DrugCount} ===",
                    refCount, drugCount);
            }
            catch (OperationCanceledException)
            {
                progress.Status = "cancelled";
                progress.CompletedAt = DateTime.UtcNow;
            }
            catch (Exception ex)
            {
                progress.Status = "failed";
                progress.Error = ex.Message;
                progress.CompletedAt = DateTime.UtcNow;
                _logger.LogError(ex, "Auto-init import failed");
            }
        }, cts.Token);

        return importId;
    }

    /// <summary>
    /// Cancels a running import.
    /// </summary>
    public bool CancelImport(string importId)
    {
        if (!string.IsNullOrEmpty(importId) && _cancellationTokens.TryGetValue(importId, out var cts))
        {
            cts.Cancel();
            return true;
        }

        // Cancel any running import
        foreach (var (key, tokenSource) in _cancellationTokens)
        {
            if (_activeImports.TryGetValue(key, out var p) && p.Status == "running")
            {
                tokenSource.Cancel();
                return true;
            }
        }
        return false;
    }

    /// <summary>
    /// Gets progress for a specific import or the latest running one.
    /// </summary>
    public ImportProgress? GetProgress(string? importId = null)
    {
        if (importId != null && _activeImports.TryGetValue(importId, out var progress))
            return progress;

        return _activeImports.Values
            .OrderByDescending(p => p.Status == "running" ? 1 : 0)
            .ThenByDescending(p => p.StartedAt)
            .FirstOrDefault();
    }

    /// <summary>
    /// Gets all import progresses.
    /// </summary>
    public Dictionary<string, ImportProgress> GetAllProgress()
        => new(_activeImports);

    /// <summary>
    /// Exports drugs from a given source to a JSON file in docs/data/.
    /// </summary>
    private async Task ExportSourceToFileAsync(string source)
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var exporter = scope.ServiceProvider.GetRequiredService<DrugFileExporter>();
            var count = await exporter.ExportSourceAsync(source);
            _logger.LogInformation("Auto-exported {Count} drugs from {Source} to file", count, source);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to auto-export {Source} to file (non-critical)", source);
        }
    }

}
