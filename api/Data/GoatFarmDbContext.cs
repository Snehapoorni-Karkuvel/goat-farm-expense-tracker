using GoatFarm.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GoatFarm.Api.Data;

public class GoatFarmDbContext(DbContextOptions<GoatFarmDbContext> options) : DbContext(options)
{
    public DbSet<Batch> Batches => Set<Batch>();
    public DbSet<ExpenseLookUp> ExpenseLookUps => Set<ExpenseLookUp>();
    public DbSet<IncomeLookUp> IncomeLookUps => Set<IncomeLookUp>();
    public DbSet<Expense> Expenses => Set<Expense>();
    public DbSet<Income> Incomes => Set<Income>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ExpenseLookUp>(entity =>
        {
            entity.ToTable("ExpenseLookUp", "dbo");
            entity.HasKey(c => c.CategoryID);
            entity.Property(c => c.CategoryName).IsRequired().HasMaxLength(50);
            entity.Property(c => c.IsActive).HasDefaultValue(true);
            entity.HasIndex(c => c.CategoryName).IsUnique();
        });

        modelBuilder.Entity<IncomeLookUp>(entity =>
        {
            entity.ToTable("IncomeLookUp", "dbo");
            entity.HasKey(c => c.CategoryID);
            entity.Property(c => c.CategoryName).IsRequired().HasMaxLength(50);
            entity.Property(c => c.IsActive).HasDefaultValue(true);
            entity.HasIndex(c => c.CategoryName).IsUnique();
        });

        modelBuilder.Entity<Batch>(entity =>
        {
            entity.ToTable("Batch", "dbo");
            entity.HasKey(b => b.BatchID);
            entity.Property(b => b.BatchName).IsRequired().HasMaxLength(120).HasDefaultValue("");
            entity.Property(b => b.GoatCount).IsRequired();
            entity.Property(b => b.DeceasedGoatCount).HasDefaultValue(0);
            entity.Property(b => b.StartDate).HasColumnType("date");
            entity.Property(b => b.CreateDate).HasColumnType("datetime2(0)").HasDefaultValueSql("GETDATE()");
            entity.Property(b => b.Notes).HasMaxLength(500);
        });

        modelBuilder.Entity<Expense>(entity =>
        {
            entity.ToTable("Expenses", "dbo");
            entity.HasKey(e => e.ExpenseID);
            entity.Property(e => e.ExpenseDate).HasColumnType("date");
            entity.Property(e => e.TotalAmount).HasColumnType("decimal(12,2)");
            entity.Property(e => e.RatePerKg).HasColumnType("decimal(10,2)");
            entity.Property(e => e.Notes).HasMaxLength(500);

            entity.HasOne(e => e.Batch)
                .WithMany(b => b.Expenses)
                .HasForeignKey(e => e.BatchID)
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasOne(e => e.Category)
                .WithMany()
                .HasForeignKey(e => e.CategoryID)
                .OnDelete(DeleteBehavior.NoAction);
        });

        modelBuilder.Entity<Income>(entity =>
        {
            entity.ToTable("Income", "dbo");
            entity.HasKey(i => i.IncomeID);
            entity.Property(i => i.IncomeDate).HasColumnType("date");
            entity.Property(i => i.TotalAmount).HasColumnType("decimal(12,2)");
            entity.Property(i => i.RatePerKg).HasColumnType("decimal(10,2)");
            entity.Property(i => i.Notes).HasMaxLength(500);

            entity.HasOne(i => i.Batch)
                .WithMany(b => b.Incomes)
                .HasForeignKey(i => i.BatchID)
                .OnDelete(DeleteBehavior.NoAction);

            entity.HasOne(i => i.Category)
                .WithMany()
                .HasForeignKey(i => i.CategoryID)
                .OnDelete(DeleteBehavior.NoAction);
        });
    }
}
