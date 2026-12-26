namespace GoatFarm.Api.Models;

public record CategoryDto(int CategoryId, string CategoryName, bool IsActive);

public record CreateCategoryRequest(string CategoryName);

public record CreateBatchRequest(
    string Name,
    DateOnly StartDate,
    string? Notes
);

public record UpdateBatchRequest(
    string Name,
    DateOnly StartDate,
    string? Notes
);

public record UpdateDeceasedRequest(
    int DeceasedGoatCount
);

public record SaveTransactionRequest(
    string Type,
    int CategoryId,
    decimal TotalAmount,
    DateOnly TransactionDate,
    decimal? RatePerKg,
    int? GoatQuantity,
    string? Notes
);

public record TransactionDto(
    int Id,
    int? BatchId,
    string Type,
    int CategoryId,
    string CategoryName,
    decimal TotalAmount,
    decimal? RatePerKg,
    int? GoatQuantity,
    DateOnly TransactionDate,
    string? Notes
);

public record BatchSummaryDto(
    int Id,
    string Name,
    DateOnly StartDate,
    int BoughtGoatCount,
    int SoldGoatCount,
    int DeceasedGoatCount,
    int CurrentGoatCount,
    decimal TotalExpenses,
    decimal TotalIncome,
    decimal NetProfit,
    int TransactionCount,
    string? Notes,
    DateTime CreatedAt
);

public record BatchDetailDto(
    int Id,
    string Name,
    DateOnly StartDate,
    int BoughtGoatCount,
    int SoldGoatCount,
    int DeceasedGoatCount,
    int CurrentGoatCount,
    decimal TotalExpenses,
    decimal TotalIncome,
    decimal NetProfit,
    string? Notes,
    DateTime CreatedAt,
    List<TransactionDto> Transactions
);

public record DashboardSummaryDto(
    int TotalBatches,
    int TotalCurrentGoats,
    int TotalBoughtGoats,
    int TotalSoldGoats,
    int TotalDeceasedGoats,
    decimal TotalExpenses,
    decimal TotalIncome,
    decimal NetProfit
);
