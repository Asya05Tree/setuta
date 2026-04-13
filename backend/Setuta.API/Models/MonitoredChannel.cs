namespace Setuta.API.Models;

public class MonitoredChannel
{
    public int Id { get; set; }
    public long TelegramChatId { get; set; }
    public string Username { get; set; } = "";
    public string Title { get; set; } = "";
    public string Region { get; set; } = "";       // "Україна", "Київ", "Миколаїв", "Франція", etc.
    public string Category { get; set; } = "";      // "alert", "news", "energy"
    public string Country { get; set; } = "UA";     // ISO code: "UA", "FR", etc.
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<ChannelMessage> Messages { get; set; } = new();
}
