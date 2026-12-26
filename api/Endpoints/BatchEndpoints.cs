using GoatFarm.Api.Data;
using GoatFarm.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GoatFarm.Api.Endpoints;

public static class BatchEndpoints
{
    public static void MapGoatFarmEndpoints(this WebApplication app)
    {
        var api = app.MapGroup("/api");

        api.MapGet("/health", () => Results.Ok(new { status = "ok", timestamp = DateTime.UtcNow }));

        // Lookup categories for dropdowns / chips
        api.MapGet("/categories/expenses", async (GoatFarmDbContext db) =>
        {
            var items = await db.ExpenseLookUps
                .AsNoTracking()
                .Where(c => c.IsActive)
                .OrderBy(c => c.CategoryID)
                .Select(c => new CategoryDto(c.CategoryID, c.CategoryName, c.IsActive))
                .ToListAsync();
            return Results.Ok(items);
        });

        api.MapGet("/categories/income", async (GoatFarmDbContext db) =>
        {
            var items = await db.IncomeLookUps
                .AsNoTracking()
                .Where(c => c.IsActive)
                .OrderBy(c => c.CategoryID)
                .Select(c => new CategoryDto(c.CategoryID, c.CategoryName, c.IsActive))
                .ToListAsync();
            return Results.Ok(items);
        });

        api.MapPost("/categories/expenses", async (CreateCategoryRequest req, GoatFarmDbContext db) =>
        {
            var name = req.CategoryName?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(name) || name.Length > 50)
                return Results.BadRequest(new { error = "Category name is required (max 50 chars)." });

            if (await db.ExpenseLookUps.AnyAsync(c => c.CategoryName == name))
                return Results.BadRequest(new { error = "Expense category already exists." });

            var item = new ExpenseLookUp { CategoryName = name, IsActive = true };
            db.ExpenseLookUps.Add(item);
            await db.SaveChangesAsync();
            return Results.Created($"/api/categories/expenses/{item.CategoryID}", new CategoryDto(item.CategoryID, item.CategoryName, item.IsActive));
        });

        api.MapPost("/categories/income", async (CreateCategoryRequest req, GoatFarmDbContext db) =>
        {
            var name = req.CategoryName?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(name) || name.Length > 50)
                return Results.BadRequest(new { error = "Category name is required (max 50 chars)." });

            if (await db.IncomeLookUps.AnyAsync(c => c.CategoryName == name))
                return Results.BadRequest(new { error = "Income category already exists." });

            var item = new IncomeLookUp { CategoryName = name, IsActive = true };
            db.IncomeLookUps.Add(item);
            await db.SaveChangesAsync();
            return Results.Created($"/api/categories/income/{item.CategoryID}", new CategoryDto(item.CategoryID, item.CategoryName, item.IsActive));
        });

        // Farm-wide summary across all batches
        api.MapGet("/dashboard", async (GoatFarmDbContext db) =>
        {
            var batches = await db.Batches
                .AsNoTracking()
                .Include(b => b.Expenses)
                .Include(b => b.Incomes)
                .ToListAsync();

            var totalBought = batches.Sum(b => b.Expenses.Sum(e => e.GoatsBought ?? 0));
            var totalSold = batches.Sum(b => b.Incomes.Sum(i => i.GoatsSold ?? 0));
            var totalDeceased = batches.Sum(b => b.DeceasedGoatCount);
            var totalExpenses = batches.Sum(b => b.Expenses.Sum(e => e.TotalAmount));
            var totalIncome = batches.Sum(b => b.Incomes.Sum(i => i.TotalAmount));

            return Results.Ok(new DashboardSummaryDto(
                TotalBatches: batches.Count,
                TotalCurrentGoats: totalBought - totalSold - totalDeceased,
                TotalBoughtGoats: totalBought,
                TotalSoldGoats: totalSold,
                TotalDeceasedGoats: totalDeceased,
                TotalExpenses: totalExpenses,
                TotalIncome: totalIncome,
                NetProfit: totalIncome - totalExpenses
            ));
        });

        // List all batches
        api.MapGet("/batches", async (GoatFarmDbContext db) =>
        {
            var batches = await db.Batches
                .AsNoTracking()
                .Include(b => b.Expenses)
                .Include(b => b.Incomes)
                .OrderByDescending(b => b.StartDate)
                .ThenByDescending(b => b.BatchID)
                .ToListAsync();

            return Results.Ok(batches.Select(MapToSummary).ToList());
        });

        // Get single batch with all expenses and income merged into one ledger
        api.MapGet("/batches/{id:int}", async (int id, GoatFarmDbContext db) =>
        {
            var batch = await LoadBatchAsync(db, id, asNoTracking: true);
            return batch is null ? Results.NotFound(new { error = "Batch not found." }) : Results.Ok(MapToDetail(batch));
        });

        // Create a new batch — GoatCount always starts at 0 and increases from Expenses (GoatsBought)
        api.MapPost("/batches", async (CreateBatchRequest req, GoatFarmDbContext db) =>
        {
            var name = req.Name?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(name))
                return Results.BadRequest(new { error = "Batch name is required." });
            if (name.Length > 120)
                return Results.BadRequest(new { error = "Batch name must be 120 characters or fewer." });

            var batch = new Batch
            {
                BatchName = name,
                StartDate = req.StartDate,
                GoatCount = 0,
                DeceasedGoatCount = 0,
                CreateDate = DateTime.Now,
                Notes = string.IsNullOrWhiteSpace(req.Notes) ? null : req.Notes.Trim()
            };

            db.Batches.Add(batch);
            await db.SaveChangesAsync();

            var created = await LoadBatchAsync(db, batch.BatchID, asNoTracking: true);
            return Results.Created($"/api/batches/{batch.BatchID}", MapToDetail(created!));
        });

        // Update batch metadata
        api.MapPut("/batches/{id:int}", async (int id, UpdateBatchRequest req, GoatFarmDbContext db) =>
        {
            var batch = await LoadBatchAsync(db, id);
            if (batch is null)
                return Results.NotFound(new { error = "Batch not found." });

            var name = req.Name?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(name))
                return Results.BadRequest(new { error = "Batch name is required." });

            batch.BatchName = name;
            batch.StartDate = req.StartDate;
            batch.Notes = string.IsNullOrWhiteSpace(req.Notes) ? null : req.Notes.Trim();

            await db.SaveChangesAsync();
            return Results.Ok(MapToDetail(batch));
        });

        // Update deceased goat count directly and recalculate live GoatCount
        api.MapPatch("/batches/{id:int}/deceased", async (int id, UpdateDeceasedRequest req, GoatFarmDbContext db) =>
        {
            var batch = await LoadBatchAsync(db, id);
            if (batch is null)
                return Results.NotFound(new { error = "Batch not found." });

            if (req.DeceasedGoatCount < 0)
                return Results.BadRequest(new { error = "Deceased goat count cannot be negative." });

            var bought = batch.Expenses.Sum(e => e.GoatsBought ?? 0);
            var sold = batch.Incomes.Sum(i => i.GoatsSold ?? 0);
            var remaining = bought - sold - req.DeceasedGoatCount;

            if (remaining < 0)
                return Results.BadRequest(new { error = $"Deceased + sold goats cannot exceed goats bought ({bought})." });

            batch.DeceasedGoatCount = req.DeceasedGoatCount;
            batch.GoatCount = remaining;

            await db.SaveChangesAsync();
            return Results.Ok(MapToDetail(batch));
        });

        // Delete a batch and its expenses/income (NO ACTION FKs require explicit removal)
        api.MapDelete("/batches/{id:int}", async (int id, GoatFarmDbContext db) =>
        {
            var batch = await LoadBatchAsync(db, id);
            if (batch is null)
                return Results.NotFound(new { error = "Batch not found." });

            db.Expenses.RemoveRange(batch.Expenses);
            db.Incomes.RemoveRange(batch.Incomes);
            db.Batches.Remove(batch);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        // Add Expense or Income entry to a batch
        api.MapPost("/batches/{id:int}/transactions", async (int id, SaveTransactionRequest req, GoatFarmDbContext db) =>
        {
            var batch = await LoadBatchAsync(db, id);
            if (batch is null)
                return Results.NotFound(new { error = "Batch not found." });

            var ratePerKg = req.RatePerKg is > 0 ? req.RatePerKg : null;
            var goatQty = req.GoatQuantity is > 0 ? req.GoatQuantity : null;
            var notes = string.IsNullOrWhiteSpace(req.Notes) ? null : req.Notes.Trim();

            if (req.RatePerKg is < 0)
                return Results.BadRequest(new { error = "Rate per kg must be greater than zero." });
            if (req.GoatQuantity is < 0)
                return Results.BadRequest(new { error = "Goat quantity cannot be negative." });

            if (req.Type.Equals("Expense", StringComparison.OrdinalIgnoreCase))
            {
                if (req.TotalAmount <= 0)
                    return Results.BadRequest(new { error = "Expense amount must be greater than zero." });

                var cat = await db.ExpenseLookUps.FindAsync(req.CategoryId);
                if (cat is null)
                    return Results.BadRequest(new { error = "Invalid expense category." });

                var expense = new Expense
                {
                    BatchID = batch.BatchID,
                    ExpenseDate = req.TransactionDate,
                    CategoryID = cat.CategoryID,
                    Category = cat,
                    TotalAmount = req.TotalAmount,
                    RatePerKg = ratePerKg,
                    GoatsBought = goatQty,
                    Notes = notes
                };

                batch.Expenses.Add(expense);
                batch.GoatCount = RecalculateGoatCount(batch);
                await db.SaveChangesAsync();
                return Results.Created($"/api/batches/{batch.BatchID}/transactions/Expense/{expense.ExpenseID}", MapToDetail(batch));
            }
            else if (req.Type.Equals("Income", StringComparison.OrdinalIgnoreCase))
            {
                if (req.TotalAmount < 0)
                    return Results.BadRequest(new { error = "Income amount cannot be negative." });

                var cat = await db.IncomeLookUps.FindAsync(req.CategoryId);
                if (cat is null)
                    return Results.BadRequest(new { error = "Invalid income category." });

                var income = new Income
                {
                    BatchID = batch.BatchID,
                    IncomeDate = req.TransactionDate,
                    CategoryID = cat.CategoryID,
                    Category = cat,
                    TotalAmount = req.TotalAmount,
                    RatePerKg = ratePerKg,
                    GoatsSold = goatQty,
                    Notes = notes
                };

                batch.Incomes.Add(income);
                var remaining = RecalculateGoatCount(batch);
                if (remaining < 0)
                {
                    var available = batch.Expenses.Sum(e => e.GoatsBought ?? 0) - batch.Incomes.Where(i => i != income).Sum(i => i.GoatsSold ?? 0) - batch.DeceasedGoatCount;
                    return Results.BadRequest(new { error = $"Cannot sell {goatQty} goats when only {Math.Max(0, available)} remain in this batch. Record goats bought in Expenses first." });
                }

                batch.GoatCount = remaining;
                await db.SaveChangesAsync();
                return Results.Created($"/api/batches/{batch.BatchID}/transactions/Income/{income.IncomeID}", MapToDetail(batch));
            }

            return Results.BadRequest(new { error = "Type must be 'Expense' or 'Income'." });
        });

        // Update an existing Expense or Income entry
        api.MapPut("/batches/{id:int}/transactions/{type}/{txId:int}", async (int id, string type, int txId, SaveTransactionRequest req, GoatFarmDbContext db) =>
        {
            var batch = await LoadBatchAsync(db, id);
            if (batch is null)
                return Results.NotFound(new { error = "Batch not found." });

            var ratePerKg = req.RatePerKg is > 0 ? req.RatePerKg : null;
            var goatQty = req.GoatQuantity is > 0 ? req.GoatQuantity : null;
            var notes = string.IsNullOrWhiteSpace(req.Notes) ? null : req.Notes.Trim();

            if (type.Equals("Expense", StringComparison.OrdinalIgnoreCase))
            {
                var expense = batch.Expenses.FirstOrDefault(e => e.ExpenseID == txId);
                if (expense is null)
                    return Results.NotFound(new { error = "Expense not found." });

                if (req.TotalAmount <= 0)
                    return Results.BadRequest(new { error = "Expense amount must be greater than zero." });

                var cat = await db.ExpenseLookUps.FindAsync(req.CategoryId);
                if (cat is null)
                    return Results.BadRequest(new { error = "Invalid expense category." });

                expense.ExpenseDate = req.TransactionDate;
                expense.CategoryID = cat.CategoryID;
                expense.Category = cat;
                expense.TotalAmount = req.TotalAmount;
                expense.RatePerKg = ratePerKg;
                expense.GoatsBought = goatQty;
                expense.Notes = notes;

                var remaining = RecalculateGoatCount(batch);
                if (remaining < 0)
                    return Results.BadRequest(new { error = "Total goats bought cannot be less than sold + deceased goats." });

                batch.GoatCount = remaining;
                await db.SaveChangesAsync();
                return Results.Ok(MapToDetail(batch));
            }
            else if (type.Equals("Income", StringComparison.OrdinalIgnoreCase))
            {
                var income = batch.Incomes.FirstOrDefault(i => i.IncomeID == txId);
                if (income is null)
                    return Results.NotFound(new { error = "Income not found." });

                if (req.TotalAmount < 0)
                    return Results.BadRequest(new { error = "Income amount cannot be negative." });

                var cat = await db.IncomeLookUps.FindAsync(req.CategoryId);
                if (cat is null)
                    return Results.BadRequest(new { error = "Invalid income category." });

                income.IncomeDate = req.TransactionDate;
                income.CategoryID = cat.CategoryID;
                income.Category = cat;
                income.TotalAmount = req.TotalAmount;
                income.RatePerKg = ratePerKg;
                income.GoatsSold = goatQty;
                income.Notes = notes;

                var remaining = RecalculateGoatCount(batch);
                if (remaining < 0)
                    return Results.BadRequest(new { error = "Sold + deceased goats cannot exceed total goats bought." });

                batch.GoatCount = remaining;
                await db.SaveChangesAsync();
                return Results.Ok(MapToDetail(batch));
            }

            return Results.BadRequest(new { error = "Type must be 'Expense' or 'Income'." });
        });

        // Delete an Expense or Income entry
        api.MapDelete("/batches/{id:int}/transactions/{type}/{txId:int}", async (int id, string type, int txId, GoatFarmDbContext db) =>
        {
            var batch = await LoadBatchAsync(db, id);
            if (batch is null)
                return Results.NotFound(new { error = "Batch not found." });

            if (type.Equals("Expense", StringComparison.OrdinalIgnoreCase))
            {
                var expense = batch.Expenses.FirstOrDefault(e => e.ExpenseID == txId);
                if (expense is null)
                    return Results.NotFound(new { error = "Expense not found." });

                batch.Expenses.Remove(expense);
                db.Expenses.Remove(expense);

                var remaining = RecalculateGoatCount(batch);
                if (remaining < 0)
                    return Results.BadRequest(new { error = "Cannot delete this purchase because goats from this batch are already marked sold or deceased." });

                batch.GoatCount = remaining;
                await db.SaveChangesAsync();
                return Results.Ok(MapToDetail(batch));
            }
            else if (type.Equals("Income", StringComparison.OrdinalIgnoreCase))
            {
                var income = batch.Incomes.FirstOrDefault(i => i.IncomeID == txId);
                if (income is null)
                    return Results.NotFound(new { error = "Income not found." });

                batch.Incomes.Remove(income);
                db.Incomes.Remove(income);
                batch.GoatCount = RecalculateGoatCount(batch);
                await db.SaveChangesAsync();
                return Results.Ok(MapToDetail(batch));
            }

            return Results.BadRequest(new { error = "Type must be 'Expense' or 'Income'." });
        });
    }

    private static Task<Batch?> LoadBatchAsync(GoatFarmDbContext db, int id, bool asNoTracking = false)
    {
        IQueryable<Batch> query = db.Batches
            .Include(b => b.Expenses)
                .ThenInclude(e => e.Category)
            .Include(b => b.Incomes)
                .ThenInclude(i => i.Category);

        if (asNoTracking)
            query = query.AsNoTracking();

        return query.FirstOrDefaultAsync(b => b.BatchID == id);
    }

    private static int RecalculateGoatCount(Batch batch)
    {
        var bought = batch.Expenses.Sum(e => e.GoatsBought ?? 0);
        var sold = batch.Incomes.Sum(i => i.GoatsSold ?? 0);
        return bought - sold - batch.DeceasedGoatCount;
    }

    private static BatchSummaryDto MapToSummary(Batch b)
    {
        var bought = b.Expenses.Sum(e => e.GoatsBought ?? 0);
        var sold = b.Incomes.Sum(i => i.GoatsSold ?? 0);
        var remaining = bought - sold - b.DeceasedGoatCount;
        var totalExpenses = b.Expenses.Sum(e => e.TotalAmount);
        var totalIncome = b.Incomes.Sum(i => i.TotalAmount);

        return new BatchSummaryDto(
            Id: b.BatchID,
            Name: string.IsNullOrWhiteSpace(b.BatchName) ? $"Batch #{b.BatchID}" : b.BatchName,
            StartDate: b.StartDate,
            BoughtGoatCount: bought,
            SoldGoatCount: sold,
            DeceasedGoatCount: b.DeceasedGoatCount,
            CurrentGoatCount: remaining,
            TotalExpenses: totalExpenses,
            TotalIncome: totalIncome,
            NetProfit: totalIncome - totalExpenses,
            TransactionCount: b.Expenses.Count + b.Incomes.Count,
            Notes: b.Notes,
            CreatedAt: b.CreateDate
        );
    }

    private static BatchDetailDto MapToDetail(Batch b)
    {
        var bought = b.Expenses.Sum(e => e.GoatsBought ?? 0);
        var sold = b.Incomes.Sum(i => i.GoatsSold ?? 0);
        var remaining = bought - sold - b.DeceasedGoatCount;
        var totalExpenses = b.Expenses.Sum(e => e.TotalAmount);
        var totalIncome = b.Incomes.Sum(i => i.TotalAmount);

        var expenseRows = b.Expenses.Select(e => new TransactionDto(
            Id: e.ExpenseID,
            BatchId: e.BatchID,
            Type: "Expense",
            CategoryId: e.CategoryID,
            CategoryName: e.Category.CategoryName,
            TotalAmount: e.TotalAmount,
            RatePerKg: e.RatePerKg,
            GoatQuantity: e.GoatsBought,
            TransactionDate: e.ExpenseDate,
            Notes: e.Notes
        ));

        var incomeRows = b.Incomes.Select(i => new TransactionDto(
            Id: i.IncomeID,
            BatchId: i.BatchID,
            Type: "Income",
            CategoryId: i.CategoryID,
            CategoryName: i.Category.CategoryName,
            TotalAmount: i.TotalAmount,
            RatePerKg: i.RatePerKg,
            GoatQuantity: i.GoatsSold,
            TransactionDate: i.IncomeDate,
            Notes: i.Notes
        ));

        var transactions = expenseRows
            .Concat(incomeRows)
            .OrderByDescending(t => t.TransactionDate)
            .ThenByDescending(t => t.Id)
            .ToList();

        return new BatchDetailDto(
            Id: b.BatchID,
            Name: string.IsNullOrWhiteSpace(b.BatchName) ? $"Batch #{b.BatchID}" : b.BatchName,
            StartDate: b.StartDate,
            BoughtGoatCount: bought,
            SoldGoatCount: sold,
            DeceasedGoatCount: b.DeceasedGoatCount,
            CurrentGoatCount: remaining,
            TotalExpenses: totalExpenses,
            TotalIncome: totalIncome,
            NetProfit: totalIncome - totalExpenses,
            Notes: b.Notes,
            CreatedAt: b.CreateDate,
            Transactions: transactions
        );
    }
}
