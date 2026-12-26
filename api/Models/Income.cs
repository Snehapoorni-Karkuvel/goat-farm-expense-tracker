using System.ComponentModel.DataAnnotations;

namespace GoatFarm.Api.Models;

/// <summary>Maps directly to dbo.Income</summary>
public class Income
{
    public int IncomeID { get; set; }

    public int? BatchID { get; set; }
    public Batch? Batch { get; set; }

    public DateOnly IncomeDate { get; set; }

    public int CategoryID { get; set; }
    public IncomeLookUp Category { get; set; } = null!;

    public decimal TotalAmount { get; set; }
    public decimal? RatePerKg { get; set; }
    public int? GoatsSold { get; set; }

    [MaxLength(500)]
    public string? Notes { get; set; }
}
