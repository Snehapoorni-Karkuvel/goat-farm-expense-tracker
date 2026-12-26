using GoatFarm.Api.Data;
using GoatFarm.Api.Endpoints;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();

// Connect to SQL Server Express (localhost\SQLEXPRESS — SQL Server 2022)
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");

builder.Services.AddDbContext<GoatFarmDbContext>(options =>
    options.UseSqlServer(connectionString));

// Allow the Vite React dev server to call this API during local development
builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactDev", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://127.0.0.1:5173")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

// Ensure GoatFarmDb and tables exist, and seed starter batches on first launch
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<GoatFarmDbContext>();
    await DbInitializer.InitializeAsync(db);
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("ReactDev");

// Register all Goat Farm API endpoints
app.MapGoatFarmEndpoints();

app.Run();
