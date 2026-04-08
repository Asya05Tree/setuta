namespace Setuta.API.Models;

public class RecommendedKitItem
{
    public int Id { get; set; }
    public string NameUa { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public List<string> Keywords { get; set; } = [];
}
