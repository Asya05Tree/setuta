using System.Text.RegularExpressions;
using System.Web;
using HtmlAgilityPack;
using Setuta.API.Models;

namespace Setuta.API.Services;

public partial class CompendiumScraper
{
    private readonly HttpClient _http;
    private readonly ILogger<CompendiumScraper> _logger;
    private const string BaseUrl = "https://compendium.com.ua";

    public CompendiumScraper(HttpClient http, ILogger<CompendiumScraper> logger)
    {
        _http = http;
        _logger = logger;
        _http.DefaultRequestHeaders.Add("User-Agent",
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36");
        _http.DefaultRequestHeaders.Add("Accept-Language", "uk-UA,uk;q=0.9,en-US;q=0.8,en;q=0.7");
        _http.DefaultRequestHeaders.Add("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8");
    }

    /// <summary>
    /// Search compendium.com.ua for drug names matching the query.
    /// Returns list of (name, url) pairs.
    /// Searches both /info/ and /dec/ URL patterns.
    /// </summary>
    public async Task<List<(string Name, string Url)>> SearchAsync(string query)
    {
        var results = new List<(string, string)>();
        try
        {
            var url = $"{BaseUrl}/info/search_result_all/search_result_all.html?pn={HttpUtility.UrlEncode(query)}";
            var html = await FetchWithCurlAsync(url);
            var doc = new HtmlDocument();
            doc.LoadHtml(html);

            // compendium search results are in <a> tags with href containing /info/ or /dec/
            var links = doc.DocumentNode.SelectNodes("//a[contains(@href, '/info/') or contains(@href, '/dec/')]");
            if (links == null) return results;

            foreach (var link in links.Take(20))
            {
                var href = link.GetAttributeValue("href", "");
                var name = HtmlEntity.DeEntitize(link.InnerText).Trim();
                if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(href)) continue;
                if (href.Contains("search_result")) continue;

                var fullUrl = href.StartsWith("http") ? href : $"{BaseUrl}{href}";
                results.Add((name, fullUrl));
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to search compendium for: {Query}", query);
        }
        return results;
    }

    /// <summary>
    /// Scrape a full drug instruction page from compendium.com.ua.
    /// Uses curl for HTTP requests to avoid TLS fingerprint blocking by anti-bot systems.
    /// </summary>
    public async Task<Drug?> ScrapeInstructionAsync(string drugPageUrl)
    {
        try
        {
            var html = await FetchWithCurlAsync(drugPageUrl);
            var doc = new HtmlDocument();
            doc.LoadHtml(html);

            var drug = new Drug { SourceUrl = drugPageUrl };

            // Drug name — prefer h1, clean up title suffixes
            var titleNode = doc.DocumentNode.SelectSingleNode("//h1");
            var rawName = CleanText(titleNode?.InnerText ?? "");

            // /dec/ pages h1 may be like "Мастодинон краплі" — that's fine
            // But <title> has "Мастодинон краплі: інструкція, ціни..." — needs cleanup
            if (string.IsNullOrWhiteSpace(rawName))
            {
                titleNode = doc.DocumentNode.SelectSingleNode("//title");
                rawName = CleanText(titleNode?.InnerText ?? "");
                // Remove ": інструкція..." and "| Compendium" suffixes
                var colonIdx = rawName.IndexOf(':');
                if (colonIdx > 0) rawName = rawName[..colonIdx].Trim();
                var pipeIdx = rawName.IndexOf('|');
                if (pipeIdx > 0) rawName = rawName[..pipeIdx].Trim();
            }
            drug.Name = rawName;

            // Try to find the instruction content area
            // /dec/ pages use "instruction--content" or "instruction" classes
            // /info/ pages use "inst_norm" or "article" classes
            var contentNode = doc.DocumentNode.SelectSingleNode("//div[contains(@class, 'instruction--content')]")
                              ?? doc.DocumentNode.SelectSingleNode("//div[contains(@class, 'instruction--container')]")
                              ?? doc.DocumentNode.SelectSingleNode("//div[contains(@class, 'inst_norm')]")
                              ?? doc.DocumentNode.SelectSingleNode("//div[contains(@class, 'default-content')]")
                              ?? doc.DocumentNode.SelectSingleNode("//div[contains(@class, 'drug-viewer__main')]")
                              ?? doc.DocumentNode.SelectSingleNode("//div[contains(@class, 'article')]")
                              ?? doc.DocumentNode.SelectSingleNode("//div[@id='content']")
                              ?? doc.DocumentNode.SelectSingleNode("//main");

            if (contentNode == null)
            {
                _logger.LogWarning("Could not find content node for {Url}", drugPageUrl);
                return null;
            }

            // Parse sections by headings
            // /dec/ pages use h2.instruction-item--title for sections
            var sections = ParseSections(contentNode);

            drug.Composition = FindSection(sections,
                "склад", "состав", "composition", "діюча речовина", "діючі речовини");
            drug.Indications = FindSection(sections,
                "показання", "показания", "indications");
            drug.Contraindications = FindSection(sections,
                "протипоказання", "противопоказания", "contraindications");
            drug.Usage = FindSection(sections,
                "спосіб застосування", "способ применения", "дозування",
                "спосіб", "dosage", "застосування та дози", "застосування");
            drug.SideEffects = FindSection(sections,
                "побічні", "побічна дія", "побочные", "side effects", "небажані реакції");
            drug.Interactions = FindSection(sections,
                "взаємодія", "взаимодействие", "interaction", "лікарська взаємодія");
            drug.Overdose = FindSection(sections,
                "передозування", "передозировка", "overdose");
            drug.Storage = FindSection(sections,
                "умови зберігання", "условия хранения", "storage", "зберігання",
                "термін придатності");
            drug.Dispensing = FindSection(sections,
                "категорія відпуску", "условия отпуска", "відпуск", "dispensing");

            // Extract INN from composition or separate section
            var innSection = FindSection(sections, "мнн", "inn", "міжнародна непатентована");
            if (!string.IsNullOrEmpty(innSection))
                drug.Inn = innSection;

            // Parse active substances from composition
            drug.ActiveSubstances = ParseActiveSubstances(drug.Composition);

            // Parse interaction entries from interaction text
            drug.InteractionEntries = ParseInteractionEntries(drug.Interactions);

            // Extract keywords
            drug.ContraindicationKeywords = ExtractKeywords(drug.Contraindications, ContraindicationTerms);
            drug.SideEffectKeywords = ExtractKeywords(drug.SideEffects, SideEffectTerms);
            drug.OverdoseKeywords = ExtractKeywords(drug.Overdose, OverdoseTerms);

            return drug;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to scrape instruction from: {Url}", drugPageUrl);
            return null;
        }
    }

    /// <summary>
    /// Fetches HTML using curl to bypass TLS fingerprint detection.
    /// .NET HttpClient gets 403 from compendium.com.ua due to anti-bot TLS fingerprinting,
    /// but curl with the same User-Agent works fine.
    /// </summary>
    private async Task<string> FetchWithCurlAsync(string url)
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

    private Dictionary<string, string> ParseSections(HtmlNode contentNode)
    {
        var sections = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

        // Strategy 1: /dec/ pages — structured instruction-item blocks
        var instructionItems = contentNode.SelectNodes(".//div[contains(@class, 'instruction-item')]");
        if (instructionItems != null && instructionItems.Count > 0)
        {
            foreach (var item in instructionItems)
            {
                var titleNode = item.SelectSingleNode(".//h2[contains(@class, 'instruction-item--title')]")
                    ?? item.SelectSingleNode(".//h2")
                    ?? item.SelectSingleNode(".//h3");
                var bodyNode = item.SelectSingleNode(".//div[contains(@class, 'instruction-item--body')]")
                    ?? item.SelectSingleNode(".//div[contains(@class, 'default-content')]");

                if (titleNode == null) continue;

                var title = CleanText(titleNode.InnerText).ToLowerInvariant();
                if (string.IsNullOrWhiteSpace(title) || title.Length > 120) continue;

                var body = bodyNode != null
                    ? CleanText(bodyNode.InnerText)
                    : CleanText(item.InnerText.Replace(titleNode.InnerText, ""));

                if (!string.IsNullOrWhiteSpace(body))
                    sections[title] = body;
            }

            if (sections.Count > 0) return sections;
        }

        // Strategy 2: /info/ pages and others — headings + sibling text
        var headings = contentNode.SelectNodes(".//h2 | .//h3 | .//h4 | .//b | .//strong");
        if (headings == null)
        {
            var fullText = CleanText(contentNode.InnerText);
            sections["full"] = fullText;
            return sections;
        }

        foreach (var heading in headings)
        {
            var title = CleanText(heading.InnerText).ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(title) || title.Length > 120) continue;

            // Collect text until the next heading of same or higher level
            var text = new List<string>();
            var sibling = heading.NextSibling;
            while (sibling != null)
            {
                if (sibling.NodeType == HtmlNodeType.Element &&
                    (sibling.Name is "h2" or "h3" or "h4" ||
                     (sibling.Name is "b" or "strong" && sibling.ParentNode == heading.ParentNode)))
                    break;

                var t = CleanText(sibling.InnerText);
                if (!string.IsNullOrWhiteSpace(t))
                    text.Add(t);

                sibling = sibling.NextSibling;
            }

            if (text.Count > 0)
                sections[title] = string.Join(" ", text);
        }

        return sections;
    }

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

        // Try to extract substance + concentration patterns like "Ібупрофен 400 мг"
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

        // Split by sentences and look for drug/substance mentions with interaction types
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

            if (interactionType == null) continue;

            // Extract the substance name (capitalized word or phrase before the interaction verb)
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

    [GeneratedRegex(@"\s+")]
    private static partial Regex WhitespaceRegex();

    [GeneratedRegex(@"([А-ЯЄІЇҐа-яєіїґA-Za-z\s\-]+?)\s+(\d+[\.,]?\d*\s*(?:мг|г|мл|мкг|МО|ОД|%))")]
    private static partial Regex SubstanceRegex();

    [GeneratedRegex(@"(?:з|із|при|та)\s+([А-ЯЄІЇҐа-яєіїґA-Za-z\s\-]{3,40})")]
    private static partial Regex SubstanceNameRegex();

    private static readonly string[] ContraindicationTerms =
    [
        "виразкова хвороба", "панкреатит", "серцева недостатність", "печінкова недостатність",
        "ниркова недостатність", "вагітність", "лактація", "астма", "діабет", "гіпертензія",
        "глаукома", "епілепсія", "депресія", "алергія", "анемія", "тромбоцитопенія",
        "кровотеча", "інфаркт", "інсульт", "аритмія", "гіпотиреоз", "гіпертиреоз",
    ];

    private static readonly string[] SideEffectTerms =
    [
        "нудота", "блювання", "діарея", "головний біль", "запаморочення", "сонливість",
        "безсоння", "алергія", "висип", "свербіж", "набряк", "тахікардія", "брадикардія",
        "підвищення ат", "зниження ат", "кровотеча", "біль у животі", "сухість у роті",
        "порушення зору", "шум у вухах", "тремор", "судоми", "анафілаксія",
    ];

    private static readonly string[] OverdoseTerms =
    [
        "нудота", "блювання", "сплутаність свідомості", "судоми", "кома", "тахікардія",
        "брадикардія", "ураження печінки", "ниркова недостатність", "зупинка дихання",
        "гіпотензія", "аритмія", "гіпоглікемія",
    ];
}
