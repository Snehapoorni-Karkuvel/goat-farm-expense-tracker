using System.ComponentModel.DataAnnotations;

namespace GoatFarm.Api.Models;

/// <summary>Maps directly to dbo.Expenses</summary>
public class Expense
{
    public int ExpenseID { get; set; }

    public int? BatchID { get; set; }
    public Batch? Batch { get; set; }

    public DateOnly ExpenseDate { get; set; }

    public int CategoryID { get; set; }
    public ExpenseLookUp Category { get; set; } = null!;

    public decimal TotalAmount { get; set; }
    public decimal? RatePerKg { get; set; }
    public int? GoatsBought { get; set; }

    [MaxLength(500)]
    public string? Notes { get; set; }
}
