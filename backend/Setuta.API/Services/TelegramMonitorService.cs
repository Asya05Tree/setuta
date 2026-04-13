using System.Web;
using HtmlAgilityPack;
using Microsoft.EntityFrameworkCore;
using Setuta.API.Data;
using Setuta.API.Models;

namespace Setuta.API.Services;

/// <summary>
/// Scrapes public Telegram channels via t.me/s/{username} (no bot required).
/// </summary>
public class TelegramMonitorService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<TelegramMonitorService> _logger;
    private readonly HttpClient _http;

    public TelegramMonitorService(
        IServiceScopeFactory scopeFactory,
        ILogger<TelegramMonitorService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
        _http = new HttpClient();
        _http.DefaultRequestHeaders.UserAgent.ParseAdd(
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36");
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        _logger.LogInformation("Telegram channel scraper started");

        await SeedDefaultChannelsAsync();

        while (!ct.IsCancellationRequested)
        {
            try
            {
                await ScrapeAllChannelsAsync(ct);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(ex, "Error in scrape cycle");
            }

            // Wait 2 minutes between full cycles
            await Task.Delay(TimeSpan.FromMinutes(2), ct);
        }
    }

    private async Task ScrapeAllChannelsAsync(CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var channels = await db.MonitoredChannels
            .Where(c => c.IsActive && c.Username != "")
            .ToListAsync(ct);

        foreach (var channel in channels)
        {
            if (ct.IsCancellationRequested) break;

            try
            {
                var count = await ScrapeChannelAsync(db, channel, ct);
                if (count > 0)
                    _logger.LogInformation("Scraped {Count} new messages from @{Username}", count, channel.Username);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogWarning(ex, "Failed to scrape @{Username}", channel.Username);
            }

            // Small delay between channels to be polite
            await Task.Delay(TimeSpan.FromMilliseconds(500), ct);
        }
    }

    private async Task<int> ScrapeChannelAsync(AppDbContext db, MonitoredChannel channel, CancellationToken ct)
    {
        var url = $"https://t.me/s/{channel.Username}";
        var html = await _http.GetStringAsync(url, ct);

        var doc = new HtmlDocument();
        doc.LoadHtml(html);

        // Each message: <div class="tgme_widget_message ..." data-post="channel/12345">
        var messageNodes = doc.DocumentNode.SelectNodes(
            "//div[contains(@class, 'tgme_widget_message') and @data-post]");

        if (messageNodes == null) return 0;

        var added = 0;

        foreach (var node in messageNodes)
        {
            var dataPost = node.GetAttributeValue("data-post", "");
            // data-post = "air_alert_mk/14886"
            var parts = dataPost.Split('/');
            if (parts.Length < 2 || !int.TryParse(parts[^1], out var msgId)) continue;

            // Check duplicate
            if (await db.ChannelMessages.AnyAsync(
                    m => m.ChannelId == channel.Id && m.TelegramMessageId == msgId, ct))
                continue;

            // Text
            var textNode = node.SelectSingleNode(".//div[contains(@class, 'tgme_widget_message_text')]");
            var text = textNode != null ? CleanHtml(textNode.InnerHtml) : "";
            if (string.IsNullOrWhiteSpace(text)) continue;

            // Date
            var timeNode = node.SelectSingleNode(".//time[@datetime]");
            var dateStr = timeNode?.GetAttributeValue("datetime", "");
            var date = DateTime.TryParse(dateStr, out var parsed) ? parsed.ToUniversalTime() : DateTime.UtcNow;

            db.ChannelMessages.Add(new ChannelMessage
            {
                ChannelId = channel.Id,
                TelegramMessageId = msgId,
                Text = text,
                Date = date,
            });
            added++;
        }

        if (added > 0)
            await db.SaveChangesAsync(ct);

        return added;
    }

    /// <summary>
    /// Converts message HTML to readable text: strips tags, decodes entities, keeps line breaks.
    /// </summary>
    private static string CleanHtml(string html)
    {
        // <br/> → newline
        html = html.Replace("<br/>", "\n").Replace("<br>", "\n").Replace("<br />", "\n");
        // Bold markers
        html = System.Text.RegularExpressions.Regex.Replace(html, @"<b>(.*?)</b>", "$1");
        html = System.Text.RegularExpressions.Regex.Replace(html, @"<i[^>]*>(.*?)</i>", "$1");
        html = System.Text.RegularExpressions.Regex.Replace(html, @"<a[^>]*>(.*?)</a>", "$1");
        // Strip remaining tags
        html = System.Text.RegularExpressions.Regex.Replace(html, @"<[^>]+>", "");
        // Decode HTML entities
        html = HttpUtility.HtmlDecode(html);
        return html.Trim();
    }

    private async Task SeedDefaultChannelsAsync()
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        if (await db.MonitoredChannels.AnyAsync()) return;

        var defaults = new List<MonitoredChannel>
        {
            // ========== Тривога (alert) — Україна ==========
            new() { Username = "air_alert_ua", Title = "Повітряна тривога — Україна", Region = "Україна", Category = "alert", Country = "UA" },

            // Регіони
            new() { Username = "trevoga_kieve", Title = "Тривога — Київ", Region = "Київ", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_mk", Title = "Повітряна тривога — Миколаїв", Region = "Миколаїв", Category = "alert", Country = "UA" },
            new() { Username = "vozdushnaya_trevoga_odessa", Title = "Тривога — Одеса", Region = "Одеса", Category = "alert", Country = "UA" },
            new() { Username = "vozdushnaya_trevoga_zaporozhe", Title = "Тривога — Запоріжжя", Region = "Запоріжжя", Category = "alert", Country = "UA" },
            new() { Username = "dnepr_trevogaa", Title = "Тривога — Дніпро", Region = "Дніпро", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_kharkivska", Title = "Повітряна тривога — Харків", Region = "Харків", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_lvivska", Title = "Повітряна тривога — Львів", Region = "Львів", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_vinnytska", Title = "Повітряна тривога — Вінниця", Region = "Вінниця", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_poltavska", Title = "Повітряна тривога — Полтава", Region = "Полтава", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_zhytomyrska", Title = "Повітряна тривога — Житомир", Region = "Житомир", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_cherkaska", Title = "Повітряна тривога — Черкаси", Region = "Черкаси", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_sumska", Title = "Повітряна тривога — Суми", Region = "Суми", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_rivnenska", Title = "Повітряна тривога — Рівне", Region = "Рівне", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_volynska", Title = "Повітряна тривога — Волинь", Region = "Волинь", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_ternopilska", Title = "Повітряна тривога — Тернопіль", Region = "Тернопіль", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_ivano_frankivska", Title = "Повітряна тривога — Івано-Франківськ", Region = "Івано-Франківськ", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_khmelnytska", Title = "Повітряна тривога — Хмельницький", Region = "Хмельницький", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_chernihivska", Title = "Повітряна тривога — Чернігів", Region = "Чернігів", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_chernivetska", Title = "Повітряна тривога — Чернівці", Region = "Чернівці", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_zakarpatska", Title = "Повітряна тривога — Закарпаття", Region = "Закарпаття", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_kirovohradska", Title = "Повітряна тривога — Кропивницький", Region = "Кропивницький", Category = "alert", Country = "UA" },
            new() { Username = "air_alert_khersonska", Title = "Повітряна тривога — Херсон", Region = "Херсон", Category = "alert", Country = "UA" },

            // ========== Новини (news) — ОДА/ОВА ==========
            new() { Username = "mykolaivskaODA", Title = "Миколаївська ОДА", Region = "Миколаїв", Category = "news", Country = "UA" },
            new() { Username = "odeskaODA", Title = "Одеська ОДА", Region = "Одеса", Category = "news", Country = "UA" },
            new() { Username = "V_Zelenskiy_official", Title = "Президент Зеленський", Region = "Україна", Category = "news", Country = "UA" },

            // ========== Міжнародні (news) ==========
            new() { Username = "emmanuelmacron", Title = "Emmanuel Macron", Region = "Франція", Category = "news", Country = "FR" },
        };

        db.MonitoredChannels.AddRange(defaults);
        await db.SaveChangesAsync();
        _logger.LogInformation("Seeded {Count} default monitored channels", defaults.Count);
    }
}
