using System.Text;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;
using Setuta.API.Models;

namespace Setuta.API.Services;

/// <summary>
/// Imports drug registry data from data.gov.ua — the official Ukrainian Open Data portal.
/// CSV: https://data.gov.ua/.../reestr-lz.csv (~9MB, UTF-8, semicolon-delimited)
///
/// Contains: drug name, INN, chemical name, form, composition, ATC codes,
/// storage conditions, manufacturer, registration dates, status.
/// Full instructions (indications, contraindications, etc.) come from Compendium/Tabletki scrapers.
/// </summary>
public partial class DrlzImporter
{
    private readonly HttpClient _http;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<DrlzImporter> _logger;

    private const string DataGovUrl =
        "https://data.gov.ua/dataset/fded13b8-4e2c-4c48-bf14-65d0e3106463/resource/17f245cd-86f7-404e-8ee1-dfd0e186ee6a/download/reestr-lz.csv";

    public DrlzImporter(HttpClient http, IServiceScopeFactory scopeFactory, ILogger<DrlzImporter> logger)
    {
        _http = http;
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    /// <summary>
    /// Downloads and imports the DRLZ CSV from data.gov.ua.
    /// Creates DrugReference entries tagged with Source="drlz". Each row in DrlZ
    /// becomes one row in DrugReferences. Dedup happens only within Source="drlz"
    /// by NormalizedName — cross-source dedup is performed lazily by DrugService
    /// when materializing canonical Drug entries.
    /// </summary>
    public async Task ImportAsync(ImportProgress progress, CancellationToken ct = default)
    {
        progress.CurrentItem = "Завантаження реєстру з data.gov.ua...";
        string csvContent;

        try
        {
            csvContent = await DownloadCsvAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to download DRLZ registry from data.gov.ua");
            progress.Error = $"Не вдалося завантажити реєстр: {ex.Message}";
            progress.Status = "failed";
            return;
        }

        var lines = csvContent.Split('\n', StringSplitOptions.RemoveEmptyEntries);
        if (lines.Length < 2)
        {
            progress.Error = "Порожній CSV файл";
            progress.Status = "failed";
            return;
        }

        // Parse header to find column indices
        var header = ParseCsvLine(lines[0]);
        var colMap = BuildColumnMap(header);

        _logger.LogInformation("DRLZ CSV: {LineCount} rows, columns: Name={Name}, INN={Inn}, Composition={Comp}, Form={Form}, Dispensing={Disp}",
            lines.Length - 1, colMap.NameIndex, colMap.InnIndex,
            colMap.CompositionIndex, colMap.FormIndex, colMap.DispensingIndex);

        if (colMap.NameIndex < 0)
        {
            _logger.LogError("DRLZ CSV: could not find drug name column. Headers: {Headers}",
                string.Join(" | ", header));
            progress.Error = "Невідомий формат CSV — не знайдено колонку з назвою";
            progress.Status = "failed";
            return;
        }

        progress.TotalDiscovered = lines.Length - 1;

        // Batch processing: collect existing names to reduce DB queries
        var batchSize = 100;
        for (int batchStart = 1; batchStart < lines.Length; batchStart += batchSize)
        {
            ct.ThrowIfCancellationRequested();

            var batchEnd = Math.Min(batchStart + batchSize, lines.Length);
            var batch = new List<ParsedDrugEntry>();

            for (int i = batchStart; i < batchEnd; i++)
            {
                var fields = ParseCsvLine(lines[i]);
                if (fields.Length <= colMap.NameIndex) continue;

                var name = CleanField(fields, colMap.NameIndex);
                if (string.IsNullOrWhiteSpace(name) || name.Length < 2)
                {
                    progress.Skipped++;
                    progress.Processed++;
                    continue;
                }

                // Skip entries with status "Виключено" (excluded from registry)
                var status = CleanField(fields, colMap.StatusIndex);
                if (status.Contains("виключ", StringComparison.OrdinalIgnoreCase))
                {
                    progress.Skipped++;
                    progress.Processed++;
                    continue;
                }

                batch.Add(new ParsedDrugEntry
                {
                    Name = name,
                    Inn = CleanField(fields, colMap.InnIndex),
                    Manufacturer = CleanField(fields, colMap.ManufacturerIndex),
                    Composition = CleanField(fields, colMap.CompositionIndex),
                    Storage = CleanField(fields, colMap.StorageIndex),
                    Form = CleanField(fields, colMap.FormIndex),
                    AtcCode = CleanField(fields, colMap.AtcIndex),
                    PharmGroup = CleanField(fields, colMap.PharmGroupIndex),
                    Dispensing = CleanField(fields, colMap.DispensingIndex),
                    InstructionUrl = CleanField(fields, colMap.InstructionUrlIndex),
                });
            }

            if (batch.Count == 0) continue;

            progress.CurrentItem = batch[0].Name;

            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

                // Compute normalized keys for the whole batch
                var entryKeys = batch
                    .Select(b => (Entry: b, Key: NameNormalizer.Normalize(b.Name)))
                    .Where(x => !string.IsNullOrEmpty(x.Key))
                    .ToList();

                // Dedup ONLY within Source="drlz". A drug in compendium/tabletki
                // with the same name does not block insertion here.
                var batchKeys = entryKeys.Select(x => x.Key).Distinct().ToList();
                var existingKeys = await db.DrugReferences
                    .Where(r => r.Source == "drlz" && batchKeys.Contains(r.NameNormalized))
                    .Select(r => r.NameNormalized)
                    .ToListAsync(ct);
                var existingSet = new HashSet<string>(existingKeys, StringComparer.Ordinal);

                foreach (var (entry, key) in entryKeys)
                {
                    if (existingSet.Contains(key))
                    {
                        progress.Skipped++;
                        progress.Processed++;
                        continue;
                    }

                    var refEntry = new DrugReference
                    {
                        Name = entry.Name,
                        NameNormalized = key,
                        Source = "drlz",
                        Inn = entry.Inn,
                        Manufacturer = entry.Manufacturer,
                        Composition = entry.Composition,
                        Storage = entry.Storage,
                        Dispensing = entry.Dispensing,
                        Usage = !string.IsNullOrEmpty(entry.Form)
                            ? $"Форма випуску: {entry.Form}"
                            : "",
                        SourceUrl = !string.IsNullOrEmpty(entry.InstructionUrl) && entry.InstructionUrl.StartsWith("http")
                            ? entry.InstructionUrl
                            : "drlz-registry",
                        ScrapedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow,
                    };

                    // Active substance from INN goes into JSON column
                    if (!string.IsNullOrEmpty(entry.Inn))
                    {
                        refEntry.ActiveSubstancesJson = System.Text.Json.JsonSerializer.Serialize(
                            new[] { new { NameUa = entry.Inn, NameLat = "", Concentration = "" } });
                    }

                    db.DrugReferences.Add(refEntry);
                    existingSet.Add(key); // Prevent intra-batch duplicates
                    progress.Added++;
                    progress.Processed++;
                }

                // Account for entries that produced an empty key (rare — names that normalize to nothing)
                var dropped = batch.Count - entryKeys.Count;
                if (dropped > 0)
                {
                    progress.Skipped += dropped;
                    progress.Processed += dropped;
                }

                await db.SaveChangesAsync(ct);
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "DRLZ: failed to save batch starting with {Name}", batch[0].Name);
                progress.Failed += batch.Count;
                progress.Processed += batch.Count;
            }

            // Log progress periodically
            if (progress.Processed % 1000 == 0)
            {
                _logger.LogInformation("DRLZ import: {Processed}/{Total} (added: {Added}, skipped: {Skipped})",
                    progress.Processed, progress.TotalDiscovered, progress.Added, progress.Skipped);
            }
        }
    }

    private async Task<string> DownloadCsvAsync(CancellationToken ct)
    {
        _logger.LogInformation("Downloading DRLZ CSV from data.gov.ua...");

        var response = await _http.GetAsync(DataGovUrl, ct);
        response.EnsureSuccessStatusCode();

        // data.gov.ua CSV is in Windows-1251 encoding
        var bytes = await response.Content.ReadAsByteArrayAsync(ct);
        Encoding.RegisterProvider(CodePagesEncodingProvider.Instance);
        var win1251 = Encoding.GetEncoding(1251);
        var content = win1251.GetString(bytes);

        _logger.LogInformation("Downloaded DRLZ CSV: {Size} chars", content.Length);
        return content;
    }

    private static string CleanField(string[] fields, int index)
    {
        if (index < 0 || index >= fields.Length) return string.Empty;
        return fields[index].Trim().Trim('"');
    }

    private static string[] ParseCsvLine(string line)
    {
        var result = new List<string>();
        var delimiter = line.Contains(';') ? ';' : ',';
        var inQuotes = false;
        var field = new StringBuilder();

        foreach (var ch in line)
        {
            if (ch == '"')
            {
                inQuotes = !inQuotes;
            }
            else if (ch == delimiter && !inQuotes)
            {
                result.Add(field.ToString());
                field.Clear();
            }
            else
            {
                field.Append(ch);
            }
        }
        result.Add(field.ToString());

        return result.ToArray();
    }

    private static ColumnMap BuildColumnMap(string[] header)
    {
        var map = new ColumnMap();

        for (int i = 0; i < header.Length; i++)
        {
            var col = header[i].Trim().Trim('"').ToLowerInvariant();

            // Real data.gov.ua CSV columns:
            // "торгівельне найменування" — drug trade name
            if (col.Contains("торгівельне") || col.Contains("торгов") || col.Contains("назва лікарського"))
                map.NameIndex = i;
            // "міжнародне непатентоване найменування" — INN
            else if (col.Contains("міжнародне непатентоване") || col.Contains("мнн") || col == "inn")
                map.InnIndex = i;
            // No separate chemical name column — INN serves as InnLat
            // "форма випуску"
            else if (col.Contains("форма"))
                map.FormIndex = i;
            // "умови відпуску"
            else if (col.Contains("умови відпуску"))
                map.DispensingIndex = i;
            // "склад (діючі)"
            else if (col.Contains("склад"))
                map.CompositionIndex = i;
            // "фармакотерапевтична група"
            else if (col.Contains("фармакотерапевтичн"))
                map.PharmGroupIndex = i;
            // "код атс" (ATC codes)
            else if (col.Contains("код атс") || col.Contains("атх") || col.Contains("atc"))
                map.AtcIndex = i;
            // "тип лз" — drug type (Звичайний, etc.)
            else if (col.Contains("тип лз"))
                map.StatusIndex = i;
            // "дата закінчення" — expiry/validity
            else if (col.Contains("дата закінчення"))
                map.ExpiryIndex = i;
            // "термін придатності"
            else if (col.Contains("термін придатності") && !col.Contains("значення") && !col.Contains("одиниця"))
                map.StorageIndex = i;
            // "url інструкції"
            else if (col.Contains("url інструкції") || col.Contains("url інструкц"))
                map.InstructionUrlIndex = i;
        }

        // Fallback: if "назва лікарського засобу" not found, try any "назва" column
        if (map.NameIndex < 0)
        {
            for (int i = 0; i < header.Length; i++)
            {
                var col = header[i].Trim().Trim('"').ToLowerInvariant();
                if (col.Contains("назва") && !col.Contains("хімічна") && !col.Contains("міжнародна"))
                {
                    map.NameIndex = i;
                    break;
                }
            }
        }

        return map;
    }

    private struct ColumnMap
    {
        public int NameIndex = -1;
        public int InnIndex = -1;
        public int ManufacturerIndex = -1;
        public int CompositionIndex = -1;
        public int FormIndex = -1;
        public int StorageIndex = -1;
        public int AtcIndex = -1;
        public int PharmGroupIndex = -1;
        public int StatusIndex = -1;
        public int DispensingIndex = -1;
        public int ExpiryIndex = -1;
        public int InstructionUrlIndex = -1;

        public ColumnMap() { }
    }

    private class ParsedDrugEntry
    {
        public string Name { get; set; } = "";
        public string Inn { get; set; } = "";
        public string Manufacturer { get; set; } = "";
        public string Composition { get; set; } = "";
        public string Storage { get; set; } = "";
        public string Form { get; set; } = "";
        public string AtcCode { get; set; } = "";
        public string PharmGroup { get; set; } = "";
        public string Dispensing { get; set; } = "";
        public string InstructionUrl { get; set; } = "";
    }
}
