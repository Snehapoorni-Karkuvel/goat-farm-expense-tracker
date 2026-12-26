using System.ComponentModel.DataAnnotations;

namespace GoatFarm.Api.Models;

/// <summary>Maps directly to dbo.Batch</summary>
public class Batch
{
    public int BatchID { get; set; }

    [Required, MaxLength(120)]
    public string BatchName { get; set; } = string.Empty;

    /// <summary>Current remaining live goats in this batch (bought - sold - deceased).</summary>
    public int GoatCount { get; set; }

    public int DeceasedGoatCount { get; set; }

    public DateOnly StartDate { get; set; }

    public DateTime CreateDate { get; set; } = DateTime.Now;

    [MaxLength(500)]
    public string? Notes { get; set; }

    public ICollection<Expense> Expenses { get; set; } = new List<Expense>();
    public ICollection<Income> Incomes { get; set; } = new List<Income>();
}
