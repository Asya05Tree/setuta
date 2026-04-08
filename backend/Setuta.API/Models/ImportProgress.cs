namespace Setuta.API.Models;

public class ImportProgress
{
    public string Source { get; set; } = string.Empty;
    public string Status { get; set; } = "idle"; // idle, running, completed, failed
    public int TotalDiscovered { get; set; }
    public int Processed { get; set; }
    public int Added { get; set; }
    public int Skipped { get; set; }
    public int Failed { get; set; }
    public string? CurrentItem { get; set; }
    public string? Error { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime? CompletedAt { get; set; }

    public double ProgressPercent => TotalDiscovered > 0
        ? Math.Round((double)Processed / TotalDiscovered * 100, 1)
        : 0;
}
