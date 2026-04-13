using Microsoft.EntityFrameworkCore;
using Setuta.API.Models;

namespace Setuta.API.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Drug> Drugs => Set<Drug>();
    public DbSet<DrugSynonym> DrugSynonyms => Set<DrugSynonym>();
    public DbSet<DrugActiveSubstance> DrugActiveSubstances => Set<DrugActiveSubstance>();
    public DbSet<DrugInteraction> DrugInteractions => Set<DrugInteraction>();
    public DbSet<RecommendedKitItem> RecommendedKitItems => Set<RecommendedKitItem>();
    public DbSet<DrugReference> DrugReferences => Set<DrugReference>();
    public DbSet<MonitoredChannel> MonitoredChannels => Set<MonitoredChannel>();
    public DbSet<ChannelMessage> ChannelMessages => Set<ChannelMessage>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Drug>(e =>
        {
            e.HasIndex(d => d.Name);
            e.HasIndex(d => d.Inn);
            e.HasIndex(d => d.NormalizedName);
            e.Property(d => d.ContraindicationKeywords).HasColumnType("text[]");
            e.Property(d => d.SideEffectKeywords).HasColumnType("text[]");
            e.Property(d => d.OverdoseKeywords).HasColumnType("text[]");
            e.Property(d => d.Sources).HasColumnType("text[]");
        });

        modelBuilder.Entity<DrugSynonym>(e =>
        {
            e.HasOne(s => s.Drug).WithMany(d => d.Synonyms).HasForeignKey(s => s.DrugId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(s => s.Name);
        });

        modelBuilder.Entity<DrugActiveSubstance>(e =>
        {
            e.HasOne(s => s.Drug).WithMany(d => d.ActiveSubstances).HasForeignKey(s => s.DrugId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<DrugInteraction>(e =>
        {
            e.HasOne(i => i.Drug).WithMany(d => d.InteractionEntries).HasForeignKey(i => i.DrugId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<RecommendedKitItem>(e =>
        {
            e.Property(r => r.Keywords).HasColumnType("text[]");
        });

        modelBuilder.Entity<MonitoredChannel>(e =>
        {
            e.HasIndex(c => c.TelegramChatId);
            e.HasIndex(c => c.Username);
            e.HasIndex(c => new { c.Region, c.Category });
        });

        modelBuilder.Entity<ChannelMessage>(e =>
        {
            e.HasOne(m => m.Channel).WithMany(c => c.Messages).HasForeignKey(m => m.ChannelId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(m => m.Date);
            e.HasIndex(m => new { m.ChannelId, m.TelegramMessageId }).IsUnique();
        });

        modelBuilder.Entity<DrugReference>(e =>
        {
            e.HasIndex(r => r.NameNormalized);
            e.HasIndex(r => r.Inn);
            e.HasIndex(r => r.Source);
            e.HasIndex(r => new { r.Source, r.NameNormalized });
            e.HasIndex(r => new { r.Source, r.SourceUrl });
            e.Property(r => r.ContraindicationKeywords).HasColumnType("text[]");
            e.Property(r => r.SideEffectKeywords).HasColumnType("text[]");
            e.Property(r => r.OverdoseKeywords).HasColumnType("text[]");
        });
    }
}
