using GoatFarm.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GoatFarm.Api.Data;

public static class DbInitializer
{
    public static async Task InitializeAsync(GoatFarmDbContext db)
    {
        // Only seed lookup categories if empty so dropdowns work out of the box.
        // Batches, Expenses, and Income always start empty (0).
        if (!await db.ExpenseLookUps.AnyAsync())
        {
            db.ExpenseLookUps.AddRange(
                new ExpenseLookUp { CategoryName = "Goat Purchase", IsActive = true },
                new ExpenseLookUp { CategoryName = "Feed & Fodder", IsActive = true },
                new ExpenseLookUp { CategoryName = "Medicine & Vet", IsActive = true },
                new ExpenseLookUp { CategoryName = "Labor", IsActive = true },
                new ExpenseLookUp { CategoryName = "Shelter", IsActive = true },
                new ExpenseLookUp { CategoryName = "Other", IsActive = true }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.IncomeLookUps.AnyAsync())
        {
            db.IncomeLookUps.AddRange(
                new IncomeLookUp { CategoryName = "Goat Sale", IsActive = true },
                new IncomeLookUp { CategoryName = "Milk", IsActive = true },
                new IncomeLookUp { CategoryName = "Manure", IsActive = true },
                new IncomeLookUp { CategoryName = "Other", IsActive = true }
            );
            await db.SaveChangesAsync();
        }
    }
}
