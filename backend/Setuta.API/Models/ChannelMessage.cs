namespace Setuta.API.Models;

public class ChannelMessage
{
    public int Id { get; set; }
    public int ChannelId { get; set; }
    public MonitoredChannel Channel { get; set; } = null!;
    public int TelegramMessageId { get; set; }
    public string Text { get; set; } = "";
    public DateTime Date { get; set; }
    public DateTime ReceivedAt { get; set; } = DateTime.UtcNow;
}
