using System.Text;
using System.Text.RegularExpressions;

namespace Setuta.API.Services;

/// <summary>
/// Aggressive drug name normalization. Used as the canonical key when merging
/// records from multiple sources (DRLZ, Compendium, Tabletki).
///
/// Examples:
///   "Дуфалак®"                                       → "дуфалак"
///   "Дуфалак® сироп 667 мг/мл флакон 500 мл №1"      → "дуфалак"
///   "Мастодинон® краплі"                             → "мастодинон"
///   "Ібупрофен - Макс"                               → "ібупрофен макс"
///   "ібупрофен-макс"                                 → "ібупрофен макс"
///   "Ibuprofen 200 mg tablets"                       → "ibuprofen"
/// </summary>
public static class NameNormalizer
{
    // Words that signal "everything after this is a dosage/form description, not part of the brand name"
    private static readonly string[] FormCutMarkers =
    [
        "таблетк", "таблетка", "табл.",
        "капсул",
        "сироп",
        "крапл", "капл",
        "крем",
        "мазь",
        "розчин",
        "раствор",
        "гель",
        "спрей",
        "аерозол", "аэрозол",
        "лосьон",
        "пластир",
        "паста",
        "линимент", "лінімент",
        "порош",
        "саше",
        "супозиторі", "свічк", "свечи",
        "ампул",
        "флакон",
        "шприц",
        "емульсі",
        "суспензі",
        "настойк",
        "настоянк",
        "ін'єкці", "инъекц",
        "інфузі",
    ];

    // Common Ukrainian/international manufacturer suffix words. When one of these
    // appears as a standalone trailing word, it's almost always a brand qualifier
    // ("Пантенол Тева", "Пантенол-Здоров'я") rather than part of the drug name itself.
    // Stripping them lets variants of the same INN collapse to one canonical entry.
    // Apostrophes have already been removed by punctuation stripping at this point.
    private static readonly HashSet<string> ManufacturerSuffixes = new(StringComparer.Ordinal)
    {
        "здоровя", "здоров",
        "тева", "teva",
        "дарниця", "дарница",
        "фармак",
        "артеріум", "артериум",
        "крка", "krka",
        "сандоз", "sandoz",
        "acino", "ачіно",
        "лекхім", "лекхим",
        "стома",
        "юріяфарм", "юрія", "юрия",
        "биофарма", "біофарма",
        "ратіофарм", "ратиофарм",
        "хемофарм",
        "польфарма", "polpharma",
        "гедеон", "ріхтер", "рихтер",
        "берінгер", "берингер",
        "плюс", // common variant qualifier ("Пантенол Плюс")
    };

    // Flavor / variant qualifiers that follow the brand name and don't change the active substance.
    // Used as cut markers so "Дуфалак Фрут" collapses to "дуфалак".
    private static readonly string[] FlavorMarkers =
    [
        "фрут", "лимон", "апельсин", "мята", "мяти",
        "ваніл", "ванил", "малин", "полуниц", "вишн",
        "шоколад", "карамель", "ягод", "ментол",
    ];

    // Regex: any digit followed (optionally with space) by mg/g/ml/% etc — start of dosage
    private static readonly Regex DosagePattern = new(
        @"\d+[\.,]?\d*\s*(мг|мкг|г\b|мл|%|од\.?|iu|iu\.?)",
        RegexOptions.Compiled | RegexOptions.IgnoreCase);

    // ®, ™, ©, ℠ and similar trademark / copyright marks
    private static readonly Regex TrademarkPattern = new(
        @"[®™©℠]",
        RegexOptions.Compiled);

    // Multiple whitespace → single space
    private static readonly Regex WhitespacePattern = new(
        @"\s+",
        RegexOptions.Compiled);

    /// <summary>
    /// Returns a clean, title-cased display form derived from the normalized key.
    /// "дуфалак" → "Дуфалак", "ібупрофен макс" → "Ібупрофен Макс".
    /// Used as the canonical Drug.Name when materializing from references — guarantees
    /// the user sees the brand name without ®, dosage suffixes, parentheticals, etc.
    /// </summary>
    public static string ToDisplay(string normalized)
    {
        if (string.IsNullOrWhiteSpace(normalized)) return string.Empty;

        var sb = new StringBuilder(normalized.Length);
        var capitalizeNext = true;
        foreach (var ch in normalized)
        {
            if (char.IsWhiteSpace(ch))
            {
                sb.Append(' ');
                capitalizeNext = true;
            }
            else if (capitalizeNext)
            {
                sb.Append(char.ToUpperInvariant(ch));
                capitalizeNext = false;
            }
            else
            {
                sb.Append(ch);
            }
        }
        return sb.ToString();
    }

    /// <summary>
    /// Returns the canonical key for a drug name. Empty string for null/empty input.
    /// </summary>
    public static string Normalize(string? name)
    {
        if (string.IsNullOrWhiteSpace(name)) return string.Empty;

        // 1. lowercase (preserves Cyrillic)
        var s = name.ToLowerInvariant();

        // 2. strip trademark / copyright marks
        s = TrademarkPattern.Replace(s, "");

        // 3. Replace dashes/underscores/slashes with spaces
        s = s.Replace('-', ' ')
             .Replace('–', ' ')
             .Replace('—', ' ')
             .Replace('_', ' ')
             .Replace('/', ' ')
             .Replace('\\', ' ');

        // 4. Strip the № marker and anything after (e.g., "№1", "№10")
        var hashIdx = s.IndexOf('№');
        if (hashIdx >= 0) s = s[..hashIdx];

        // 5. Cut at the earliest form/dosage marker
        var cutIdx = FindEarliestCut(s);
        if (cutIdx > 0) s = s[..cutIdx];

        // 6. Remove parenthetical content "(...)" that often holds latin name
        s = StripParentheticals(s);

        // 7. Drop punctuation that's not part of a brand
        var sb = new StringBuilder(s.Length);
        foreach (var ch in s)
        {
            if (char.IsLetterOrDigit(ch) || char.IsWhiteSpace(ch))
                sb.Append(ch);
        }
        s = sb.ToString();

        // 8. Collapse whitespace + trim
        s = WhitespacePattern.Replace(s, " ").Trim();

        // 9. Strip trailing manufacturer / variant qualifier words.
        // Works word-by-word from the end so "пантенол здоров плюс" → "пантенол".
        s = StripTrailingQualifiers(s);

        return s;
    }

    private static string StripTrailingQualifiers(string s)
    {
        if (string.IsNullOrEmpty(s)) return s;
        var parts = s.Split(' ', StringSplitOptions.RemoveEmptyEntries).ToList();
        while (parts.Count > 1)
        {
            var last = parts[^1];
            if (ManufacturerSuffixes.Contains(last))
            {
                parts.RemoveAt(parts.Count - 1);
                continue;
            }
            // flavor: any prefix-match against FlavorMarkers (handles "малини", "полуниці" etc.)
            if (FlavorMarkers.Any(m => last.StartsWith(m, StringComparison.Ordinal)))
            {
                parts.RemoveAt(parts.Count - 1);
                continue;
            }
            break;
        }
        return string.Join(' ', parts);
    }

    private static int FindEarliestCut(string s)
    {
        var earliest = -1;

        // Check form-word markers (must be at a word boundary)
        foreach (var marker in FormCutMarkers)
        {
            var idx = IndexOfAtWordBoundary(s, marker);
            if (idx >= 0 && (earliest < 0 || idx < earliest))
                earliest = idx;
        }

        // Check dosage pattern
        var dosageMatch = DosagePattern.Match(s);
        if (dosageMatch.Success && (earliest < 0 || dosageMatch.Index < earliest))
            earliest = dosageMatch.Index;

        // Don't cut at position 0 — that would erase the whole brand name
        // (e.g. a drug actually called "Крем-щось" must keep "крем" as the brand).
        return earliest > 0 ? earliest : -1;
    }

    private static int IndexOfAtWordBoundary(string s, string needle)
    {
        var idx = 0;
        while (idx <= s.Length - needle.Length)
        {
            var found = s.IndexOf(needle, idx, StringComparison.Ordinal);
            if (found < 0) return -1;

            // Word boundary check: previous char must be space or start of string
            if (found == 0 || char.IsWhiteSpace(s[found - 1]))
                return found;

            idx = found + 1;
        }
        return -1;
    }

    private static string StripParentheticals(string s)
    {
        var sb = new StringBuilder(s.Length);
        var depth = 0;
        foreach (var ch in s)
        {
            if (ch == '(' || ch == '[') depth++;
            else if (ch == ')' || ch == ']') { if (depth > 0) depth--; }
            else if (depth == 0) sb.Append(ch);
        }
        return sb.ToString();
    }
}
