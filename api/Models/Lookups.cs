using System.ComponentModel.DataAnnotations;

namespace GoatFarm.Api.Models;

/// <summary>Maps directly to dbo.ExpenseLookUp</summary>
public class ExpenseLookUp
{
    public int CategoryID { get; set; }

    [Required, MaxLength(50)]
    public string CategoryName { get; set; } = string.Empty;

    public bool IsActive { get; set; } = true;
}

/// <summary>Maps directly to dbo.IncomeLookUp</summary>
public class IncomeLookUp
{
    public int CategoryID { get; set; }

    [Required, MaxLength(50)]
    public string CategoryName { get; set; } = string.Empty;

    public bool IsActive { get; set; } = true;
}
