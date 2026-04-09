using System.Text.RegularExpressions;
using System.Web;
using HtmlAgilityPack;
using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;
using Setuta.API.Models;

namespace Setuta.API.Services;

/// <summary>
/// Scraper for tabletki.ua — a major Ukrainian pharmacy/drug information portal.
///
/// URL patterns:
///   Trade name page (lists all SKUs): https://tabletki.ua/uk/{DrugName}/
///   Specific product page:            https://tabletki.ua/uk/{DrugName}/{SkuId}/
///
/// Instruction sections use indexed IDs:
///   section-desktop_0  = Склад
///   section-desktop_4  = Показання
///   section-desktop_5  = Протипоказання
///   section-desktop_6  = Взаємодія
///   section-desktop_8  = Спосіб застосування та дози
///   section-desktop_9  = Передозування
///   section-desktop_10 = Побічні ефекти
///   section-desktop_11 = Термін придатності
///   section-desktop_12 = Умови зберігання
///   section-desktop_14 = Категорія відпуску
///   section-desktop_15 = Виробник
///
/// Metadata (МНН, діюча речовина, виробник) is in .product-details__additional rows.
/// </summary>
public partial class TabletkiScraper
{
    private readonly HttpClient _http;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<TabletkiScraper> _logger;
    private const string BaseUrl = "https://tabletki.ua";

    // tabletki.ua publishes a sitemap of all trade-name pages — much more reliable
    // than alphabetical browsing (the /uk/drugs/letter-X/ paths return 404 now).
    private const string TradenameSitemapUrl = "https://tabletki.ua/sitemap/sitemap-tradename-1.xml";

    public TabletkiScraper(HttpClient http, IServiceScopeFactory scopeFactory, ILogger<TabletkiScraper> logger)
    {
        _http = http;
        _scopeFactory = scopeFactory;
        _logger = logger;
        _http.DefaultRequestHeaders.Add("User-Agent",
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36");
        _http.DefaultRequestHeaders.Add("Accept-Language", "uk-UA,uk;q=0.9,en-US;q=0.8,en;q=0.7");
        _http.DefaultRequestHeaders.Add("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8");
    }

    /// <summary>
    /// Discovers all drug pages from tabletki.ua by reading the trade-name sitemap.
    /// The sitemap contains ~20k drug URLs in the form https://tabletki.ua/{Name}/.
    /// This is much more reliable than the old letter-by-letter HTML browse — those
    /// /uk/drugs/letter-X/ pages return 404 and the alphabet is now JS-rendered.
    /// </summary>
    public async Task<List<(string Name, string Url)>> DiscoverAllDrugsAsync(
        ImportProgress progress, CancellationToken ct = default)
    {
        progress.CurrentItem = "tabletki.ua: завантаження sitemap...";
        var allDrugs = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

        try
        {
            var xml = await FetchWithCurlAsync(TradenameSitemapUrl);
            var locs = SitemapLocRegex().Matches(xml);

            foreach (Match m in locs)
            {
                ct.ThrowIfCancellationRequested();
                var url = HtmlEntity.DeEntitize(m.Groups[1].Value).Trim();
                if (string.IsNullOrEmpty(url)) continue;
                if (allDrugs.ContainsKey(url)) continue;

                // Slug-derived placeholder name. The real product name will be picked
                // up by ScrapeInstructionAsync from the H1 / data-ga-product-name attr.
                var slugName = ExtractSlugName(url);
                allDrugs[url] = slugName;
            }

            _logger.LogInformation("tabletki.ua sitemap: discovered {Count} trade names", allDrugs.Count);
        }
        catch (OperationCanceledException) { throw; }
        catch (Exception ex)
        {
            _logger.LogError(ex, "tabletki.ua: failed to fetch sitemap {Url}", TradenameSitemapUrl);
        }

        progress.TotalDiscovered = allDrugs.Count;
        return allDrugs.Select(kv => (kv.Value, kv.Key)).ToList();
    }

    /// <summary>
    /// Extracts a human-readable name from the trailing slug of a tabletki URL,
    /// e.g. "https://tabletki.ua/Дуфалак/" → "Дуфалак",
    ///      "https://tabletki.ua/Нурофен-для-детей/" → "Нурофен для детей".
    /// </summary>
    private static string ExtractSlugName(string url)
    {
        try
        {
            var trimmed = url.TrimEnd('/');
            var lastSlash = trimmed.LastIndexOf('/');
            var slug = lastSlash >= 0 ? trimmed[(lastSlash + 1)..] : trimmed;
            slug = HttpUtility.UrlDecode(slug);
            return slug.Replace('-', ' ').Trim();
        }
        catch
        {
            return url;
        }
    }

    /// <summary>
    /// Scrapes a single drug instruction page from tabletki.ua.
    /// Uses the indexed section-desktop_X structure.
    /// </summary>
    public async Task<Drug?> ScrapeInstructionAsync(string drugPageUrl, CancellationToken ct = default)
    {
        try
        {
            var html = await FetchWithCurlAsync(drugPageUrl);
            var doc = new HtmlDocument();
            doc.LoadHtml(html);

            var drug = new Drug { SourceUrl = drugPageUrl };

            // --- Drug name ---
            // Primary: <h1 class="mb-3"> or data-ga-product-name attribute
            var h1 = doc.DocumentNode.SelectSingleNode("//h1[contains(@class, 'mb-3')]")
                     ?? doc.DocumentNode.SelectSingleNode("//h1");
            drug.Name = CleanText(h1?.InnerText ?? "");

            // Fallback: data-ga-product-name
            if (string.IsNullOrWhiteSpace(drug.Name))
            {
                var gaNode = doc.DocumentNode.SelectSingleNode("//*[@data-ga-product-name]");
                drug.Name = gaNode?.GetAttributeValue("data-ga-product-name", "") ?? "";
            }

            if (string.IsNullOrWhiteSpace(drug.Name)) return null;

            // --- Metadata from .product-details__additional rows ---
            ExtractMetadata(doc, drug);

            // --- Instruction sections (section-desktop_X pattern) ---
            drug.Composition = GetSectionByIndex(doc, 0);           // Склад
            drug.Indications = GetSectionByIndex(doc, 4);           // Показання
            drug.Contraindications = GetSectionByIndex(doc, 5);     // Протипоказання
            drug.Interactions = GetSectionByIndex(doc, 6);          // Взаємодія
            drug.Usage = GetSectionByIndex(doc, 8);                 // Спосіб застосування та дози
            drug.Overdose = GetSectionByIndex(doc, 9);              // Передозування
            drug.SideEffects = GetSectionByIndex(doc, 10);          // Побічні ефекти
            drug.Storage = GetSectionByIndex(doc, 12);              // Умови зберігання
            drug.Dispensing = GetSectionByIndex(doc, 14);           // Категорія відпуску

            // Manufacturer from section or metadata
            if (string.IsNullOrWhiteSpace(drug.Manufacturer))
                drug.Manufacturer = GetSectionByIndex(doc, 15);     // Виробник

            // If no sections found via indexed IDs, try heading-based fallback
            if (string.IsNullOrWhiteSpace(drug.Composition) && string.IsNullOrWhiteSpace(drug.Indications))
            {
                var contentNode = doc.DocumentNode.SelectSingleNode("//div[contains(@class, 'product-instructions-content')]")
                                  ?? doc.DocumentNode.SelectSingleNode("//div[contains(@class, 'product-instructions')]");
                if (contentNode != null)
                    ParseSectionsByHeadings(contentNode, drug);
            }

            // --- Parse structured data ---
            drug.ActiveSubstances = ParseActiveSubstances(drug.Composition);
            drug.InteractionEntries = ParseInteractionEntries(drug.Interactions);
            drug.ContraindicationKeywords = ExtractKeywords(drug.Contraindications, ContraindicationTerms);
            drug.SideEffectKeywords = ExtractKeywords(drug.SideEffects, SideEffectTerms);
            drug.OverdoseKeywords = ExtractKeywords(drug.Overdose, OverdoseTerms);

            return drug;
        }
        catch (OperationCanceledException) { throw; }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "tabletki.ua: failed to scrape {Url}", drugPageUrl);
            return null;
        }
    }

    /// <summary>
    /// Gets text content of an instruction section by its index (section-desktop_X).
    /// Content is inside div with class "product-instructions-text".
    /// </summary>
    private static string GetSectionByIndex(HtmlDocument doc, int index)
    {
        var section = doc.DocumentNode.SelectSingleNode($"//section[@id='section-desktop_{index}']");
        if (section == null) return string.Empty;

        var contentDiv = section.SelectSingleNode(".//div[contains(@class, 'product-instructions-text')]");
        return CleanText(contentDiv?.InnerText ?? section.InnerText);
    }

    /// <summary>
    /// Extracts metadata (МНН, виробник, діюча речовина) from .product-details__additional rows.
    /// </summary>
    private static void ExtractMetadata(HtmlDocument doc, Drug drug)
    {
        var rows = doc.DocumentNode.SelectNodes("//div[contains(@class, 'product-details__additional')]");
        if (rows == null) return;

        foreach (var row in rows)
        {
            var nameNode = row.SelectSingleNode(".//div[contains(@class, 'product-details__name')]");
            var valueNode = row.SelectSingleNode(".//div[contains(@class, 'product-details__description')]");
            if (nameNode == null || valueNode == null) continue;

            var label = CleanText(nameNode.InnerText).ToLowerInvariant();
            var value = CleanText(valueNode.InnerText);
            if (string.IsNullOrWhiteSpace(value)) continue;

            if (label.Contains("мнн"))
            {
                drug.Inn = value;
                // Check if there's a Latin name in the link
                var link = valueNode.SelectSingleNode(".//a");
                if (link != null)
                    drug.InnLat = CleanText(link.InnerText);
            }
            else if (label.Contains("виробник"))
            {
                drug.Manufacturer = value.Length > 200 ? value[..200] : value;
            }
            else if (label.Contains("діюча речовина"))
            {
                // Add as active substance if not already parsed from composition
                if (drug.ActiveSubstances.All(s => !s.NameUa.Equals(value, StringComparison.OrdinalIgnoreCase)))
                {
                    drug.ActiveSubstances.Add(new DrugActiveSubstance { NameUa = value });
                }
            }
        }
    }

    /// <summary>
    /// Fallback: parse sections by heading text when indexed IDs are not found.
    /// </summary>
    private static void ParseSectionsByHeadings(HtmlNode contentNode, Drug drug)
    {
        var sections = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        var headings = contentNode.SelectNodes(".//h2 | .//h3");
        if (headings == null) return;

        foreach (var heading in headings)
        {
            var title = CleanText(heading.InnerText).ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(title) || title.Length > 120) continue;

            // Get the sibling content div
            var contentDiv = heading.NextSibling;
            while (contentDiv != null && contentDiv.NodeType != HtmlNodeType.Element)
                contentDiv = contentDiv.NextSibling;

            if (contentDiv != null)
                sections[title] = CleanText(contentDiv.InnerText);
        }

        if (string.IsNullOrWhiteSpace(drug.Composition))
            drug.Composition = FindSection(sections, "склад", "состав", "composition");
        if (string.IsNullOrWhiteSpace(drug.Indications))
            drug.Indications = FindSection(sections, "показання", "показания", "indications");
        if (string.IsNullOrWhiteSpace(drug.Contraindications))
            drug.Contraindications = FindSection(sections, "протипоказання", "противопоказания");
        if (string.IsNullOrWhiteSpace(drug.Usage))
            drug.Usage = FindSection(sections, "спосіб застосування", "дозування", "застосування та дози");
        if (string.IsNullOrWhiteSpace(drug.SideEffects))
            drug.SideEffects = FindSection(sections, "побічні", "побочные");
        if (string.IsNullOrWhiteSpace(drug.Interactions))
            drug.Interactions = FindSection(sections, "взаємодія", "взаимодействие");
        if (string.IsNullOrWhiteSpace(drug.Overdose))
            drug.Overdose = FindSection(sections, "передозування", "передозировка");
        if (string.IsNullOrWhiteSpace(drug.Storage))
            drug.Storage = FindSection(sections, "умови зберігання", "зберігання");
        if (string.IsNullOrWhiteSpace(drug.Dispensing))
            drug.Dispensing = FindSection(sections, "категорія відпуску", "відпуск");
    }

    /// <summary>
    /// Crawls and saves all discovered drugs from tabletki.ua into DrugReferences
    /// with Source="tabletki". Dedup happens only within Source="tabletki" — DRLZ /
    /// Compendium rows with the same name are not affected.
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

                // Dedup ONLY against existing tabletki rows
                var preKey = NameNormalizer.Normalize(name);
                var exists = await db.DrugReferences.AnyAsync(
                    r => r.Source == "tabletki" &&
                         (r.SourceUrl == url ||
                          (preKey != "" && r.NameNormalized == preKey)),
                    ct);
                if (exists)
                {
                    progress.Skipped++;
                    progress.Processed++;
                    continue;
                }

                var drug = await ScrapeInstructionAsync(url, ct);
                if (drug == null)
                {
                    progress.Failed++;
                    progress.Processed++;
                    continue;
                }

                var key = NameNormalizer.Normalize(drug.Name);
                if (string.IsNullOrEmpty(key))
                {
                    progress.Skipped++;
                    progress.Processed++;
                    continue;
                }

                var existsByKey = await db.DrugReferences.AnyAsync(
                    r => r.Source == "tabletki" && r.NameNormalized == key, ct);
                if (existsByKey)
                {
                    progress.Skipped++;
                    progress.Processed++;
                    continue;
                }

                var refEntry = DrugReference.FromScrapedDrug(drug, "tabletki", key, url);
                db.DrugReferences.Add(refEntry);
                await db.SaveChangesAsync(ct);
                progress.Added++;
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "tabletki.ua: failed to save {Name}", name);
                progress.Failed++;
            }

            progress.Processed++;
            await Task.Delay(1000, ct); // Respectful delay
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

    #region Parsing helpers

    private static string FindSection(Dictionary<string, string> sections, params string[] keys)
    {
        foreach (var key in keys)
        {
            foreach (var (sectionKey, value) in sections)
            {
                if (sectionKey.Contains(key, StringComparison.OrdinalIgnoreCase))
                    return value;
            }
        }
        return string.Empty;
    }

    private static List<DrugActiveSubstance> ParseActiveSubstances(string composition)
    {
        var substances = new List<DrugActiveSubstance>();
        if (string.IsNullOrWhiteSpace(composition)) return substances;

        var matches = SubstanceRegex().Matches(composition);
        foreach (Match match in matches)
        {
            substances.Add(new DrugActiveSubstance
            {
                NameUa = match.Groups[1].Value.Trim(),
                Concentration = match.Groups[2].Value.Trim(),
            });
        }
        return substances;
    }

    private static List<DrugInteraction> ParseInteractionEntries(string interactionText)
    {
        var entries = new List<DrugInteraction>();
        if (string.IsNullOrWhiteSpace(interactionText)) return entries;

        var sentences = interactionText.Split(['.', ';'], StringSplitOptions.RemoveEmptyEntries);
        foreach (var sentence in sentences)
        {
            var trimmed = sentence.Trim();
            if (trimmed.Length < 15) continue;

            string? interactionType = null;
            if (trimmed.Contains("токсичн", StringComparison.OrdinalIgnoreCase))
                interactionType = "токсична комбінація";
            else if (trimmed.Contains("підвищу", StringComparison.OrdinalIgnoreCase) &&
                     trimmed.Contains("кровотеч", StringComparison.OrdinalIgnoreCase))
                interactionType = "підвищує ризик кровотечі";
            else if (trimmed.Contains("підвищу", StringComparison.OrdinalIgnoreCase) &&
                     trimmed.Contains("ризик", StringComparison.OrdinalIgnoreCase))
                interactionType = "підвищує ризик побічних ефектів";
            else if (trimmed.Contains("посилю", StringComparison.OrdinalIgnoreCase))
                interactionType = "посилює дію";
            else if (trimmed.Contains("послаблю", StringComparison.OrdinalIgnoreCase))
                interactionType = "послаблює дію";
            else if (trimmed.Contains("не рекоменд", StringComparison.OrdinalIgnoreCase) ||
                     trimmed.Contains("не слід", StringComparison.OrdinalIgnoreCase))
                interactionType = "не рекомендується поєднувати";
            else if (trimmed.Contains("знижу", StringComparison.OrdinalIgnoreCase))
                interactionType = "знижує ефективність";
            else if (trimmed.Contains("збільшу", StringComparison.OrdinalIgnoreCase))
                interactionType = "збільшує концентрацію";

            if (interactionType == null) continue;

            var substanceMatch = SubstanceNameRegex().Match(trimmed);
            var substanceName = substanceMatch.Success
                ? substanceMatch.Groups[1].Value.Trim()
                : trimmed[..Math.Min(50, trimmed.Length)];

            entries.Add(new DrugInteraction
            {
                SubstanceName = substanceName,
                Type = interactionType,
                Quote = trimmed.Length > 200 ? trimmed[..200] + "..." : trimmed,
            });
        }
        return entries;
    }

    private static List<string> ExtractKeywords(string text, string[] dictionary)
    {
        if (string.IsNullOrWhiteSpace(text)) return [];
        var lower = text.ToLowerInvariant();
        return dictionary.Where(term => lower.Contains(term)).ToList();
    }

    private static string CleanText(string text)
    {
        if (string.IsNullOrEmpty(text)) return string.Empty;
        var decoded = HttpUtility.HtmlDecode(text);
        return WhitespaceRegex().Replace(decoded, " ").Trim();
    }

    #endregion

    #region Regex & keyword dictionaries

    [GeneratedRegex(@"\s+")]
    private static partial Regex WhitespaceRegex();

    [GeneratedRegex(@"([А-ЯЄІЇҐа-яєіїґA-Za-z\s\-]+?)\s+(\d+[\.,]?\d*\s*(?:мг|г|мл|мкг|МО|ОД|%))")]
    private static partial Regex SubstanceRegex();

    [GeneratedRegex(@"(?:з|із|при|та)\s+([А-ЯЄІЇҐа-яєіїґA-Za-z\s\-]{3,40})")]
    private static partial Regex SubstanceNameRegex();

    // Captures the contents of <loc>...</loc> elements in a sitemap XML
    [GeneratedRegex(@"<loc>([^<]+)</loc>")]
    private static partial Regex SitemapLocRegex();

    private static readonly string[] ContraindicationTerms =
    [
        "виразкова хвороба", "панкреатит", "серцева недостатність", "печінкова недостатність",
        "ниркова недостатність", "вагітність", "лактація", "астма", "діабет", "гіпертензія",
        "глаукома", "епілепсія", "депресія", "алергія", "анемія", "тромбоцитопенія",
        "кровотеча", "інфаркт", "інсульт", "аритмія", "гіпотиреоз", "гіпертиреоз",
        "тромбоз", "порфірія", "міастенія", "подагра", "гіперкаліємія", "гіпокаліємія",
    ];

    private static readonly string[] SideEffectTerms =
    [
        "нудота", "блювання", "діарея", "головний біль", "запаморочення", "сонливість",
        "безсоння", "алергія", "висип", "свербіж", "набряк", "тахікардія", "брадикардія",
        "підвищення ат", "зниження ат", "кровотеча", "біль у животі", "сухість у роті",
        "порушення зору", "шум у вухах", "тремор", "судоми", "анафілаксія",
        "запор", "метеоризм", "втрата апетиту", "порушення сну",
    ];

    private static readonly string[] OverdoseTerms =
    [
        "нудота", "блювання", "сплутаність свідомості", "судоми", "кома", "тахікардія",
        "брадикардія", "ураження печінки", "ниркова недостатність", "зупинка дихання",
        "гіпотензія", "аритмія", "гіпоглікемія", "гіперкаліємія",
    ];

    #endregion
}
