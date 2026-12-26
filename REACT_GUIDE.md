# Learning React with Your Goat Farm App

Welcome! Because you are new to React, every file in `web/src/` is written using plain JavaScript + JSX (no TypeScript yet) with simple, real-world patterns. Use this guide to explore how the app works piece by piece.

---

## 1. How the 3 Layers Connect

```text
React Frontend (web/, port 5173)
       │  fetch('/api/batches')   ← proxied by web/vite.config.js
       ▼
.NET Core API (api/, port 5276)
       │  Entity Framework Core (GoatFarmDbContext)
       ▼
SQL Server Express (.\TEW_SQLEXPRESS → GoatFarmDb)
```

- Start the API: `dotnet run --project api/GoatFarm.Api.csproj --launch-profile http`
- Start React (in a second terminal): `cd web` then `npm.cmd run dev`
  *(Use `npm.cmd` in PowerShell if `npm.ps1` is blocked by execution policy, or run `npm run dev` in Command Prompt / VS Code bash.)*
- Open: `http://localhost:5173`

---

## 2. Core React Concepts (and Where to See Them)

### A. Components & JSX
A React component is just a JavaScript function that returns HTML-like markup called **JSX**.
- Start with [Navbar.jsx](web/src/components/Navbar.jsx) — the smallest component in the app.
- Notice `className` instead of `class`, and `onClick={onCreateBatch}` instead of `onclick="..."`.

### B. Props (Passing Data Down)
Parents pass data and callback functions into children as attributes called **props**.
- Look at [SummaryCards.jsx](web/src/components/SummaryCards.jsx):
  - `App.jsx` passes `<SummaryCards summary={summary} />`.
  - `SummaryCards` receives `{ summary }` and displays the 5 numbers. It owns no state.

### C. State (`useState`)
**State** is data that changes over time. When state changes, React automatically re-renders the screen.
- Look at [App.jsx](web/src/App.jsx):
  - `batches` — the array of batches loaded from SQL Server.
  - `selectedBatch` — `null` when on the home screen, or the clicked batch object when inside a batch.
  - `showCreateModal` — `true` or `false` to show/hide the Create Batch popup.

### D. Effects (`useEffect`)
`useEffect` runs code *after* React renders — typically to fetch data from an API or attach keyboard listeners.
- Look at [App.jsx](web/src/App.jsx): `useEffect(..., [loadOverview])` loads the dashboard and batches once when the page opens.
- Look at [TransactionForm.jsx](web/src/components/TransactionForm.jsx): `useEffect(..., [editingTx])` refills the form whenever you click **Edit** on a transaction row.
- Look at [BatchModal.jsx](web/src/components/BatchModal.jsx): `useEffect` listens for the `Escape` key and returns a cleanup function to remove the listener when the modal closes.

### E. Controlled Forms
Instead of reading values from the DOM on submit, React stores each input's value in state:
```jsx
<input
  value={name}
  onChange={(e) => setName(e.target.value)}
/>
```
- See [BatchModal.jsx](web/src/components/BatchModal.jsx) and [TransactionForm.jsx](web/src/components/TransactionForm.jsx).
- Notice `e.preventDefault()` inside `handleSubmit` so the browser does not refresh the page.

### F. Lists & Keys (`.map()`)
To render a list of cards or table rows, use JavaScript's `.map()` and always give each item a unique `key`.
- See [BatchList.jsx](web/src/components/BatchList.jsx): `batches.map((batch) => <article key={batch.id} ...>)`.
- See [BatchDetail.jsx](web/src/components/BatchDetail.jsx): `filteredTransactions.map((tx) => <tr key={tx.id}>...)`.

### G. Derived Values (Don't Duplicate State!)
If a value can be calculated from existing state or props, calculate it right in the component instead of creating another `useState`.
- See [GoatCountModal.jsx](web/src/components/GoatCountModal.jsx): `remaining` updates live as you type `initial`, `added`, `sold`, or `deceased`.
- See [BatchDetail.jsx](web/src/components/BatchDetail.jsx): `filteredTransactions` and `incomePct` are calculated directly from `batch` and `filter`.

### H. Conditional Rendering
Use `? :` (ternary) or `&&` to decide what appears on screen:
- In [App.jsx](web/src/App.jsx): `{selectedBatch ? <BatchDetail ... /> : <BatchList ... />}`
- In [App.jsx](web/src/App.jsx): `{showCreateModal && <BatchModal ... />}`

### I. Reusing Components
- [BatchModal.jsx](web/src/components/BatchModal.jsx) handles **both** creating a new batch and editing an existing batch depending on whether `initialBatch` is passed.
- [TransactionForm.jsx](web/src/components/TransactionForm.jsx) handles **both** adding and editing expenses/income depending on whether `editingTx` is passed.

---

## 3. Small Practice Challenges to Try Next

Once you're comfortable reading the code, try making these small changes yourself:

1. **Easy**: Add a new expense category chip called `"Transport"` in `EXPENSE_CATEGORIES` inside [TransactionForm.jsx](web/src/components/TransactionForm.jsx).
2. **Easy**: Show `"Average Cost per Goat"` (`totalExpenses / (initialGoatCount + addedGoatCount)`) as a small note inside the Expense card in [BatchDetail.jsx](web/src/components/BatchDetail.jsx).
3. **Medium**: Add a search box in [BatchList.jsx](web/src/components/BatchList.jsx) using `useState('')` and `.filter()` to filter batches by name.
4. **Medium**: Add a quick `+1 Born` button next to **Update Goat Counts** in [BatchDetail.jsx](web/src/components/BatchDetail.jsx) that calls `updateGoatCounts` with `addedGoatCount + 1`.
5. **Next Step**: Learn **React Router** (`react-router-dom`) so each batch has its own URL like `/batches/1` instead of switching views with `selectedBatch` state.

---

## 4. Database & API Endpoints Reference

Database `GoatFarmDb` is created automatically on first run of the API inside `.\TEW_SQLEXPRESS` with two tables:
- `Batches` (`Id`, `Name`, `StartDate`, `InitialGoatCount`, `AddedGoatCount`, `SoldGoatCount`, `DeceasedGoatCount`, `Notes`, `CreatedAt`)
- `BatchTransactions` (`Id`, `BatchId`, `Type`, `Category`, `Amount`, `Quantity`, `AppliedToGoatCount`, `TransactionDate`, `Description`, `CreatedAt`)

REST endpoints in [api/Endpoints/BatchEndpoints.cs](api/Endpoints/BatchEndpoints.cs):
| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/dashboard` | Farm-wide totals |
| `GET` | `/api/batches` | List all batches with counts & totals |
| `GET` | `/api/batches/{id}` | Single batch + all transactions |
| `POST` | `/api/batches` | Create a new batch |
| `PUT` | `/api/batches/{id}` | Edit batch name, start date, notes |
| `PATCH` | `/api/batches/{id}/goats` | Update goat counts directly |
| `DELETE` | `/api/batches/{id}` | Delete a batch and its transactions |
| `POST` | `/api/batches/{id}/transactions` | Add Expense or Income |
| `PUT` | `/api/batches/{id}/transactions/{txId}` | Edit Expense or Income |
| `DELETE` | `/api/batches/{id}/transactions/{txId}` | Delete Expense or Income |
