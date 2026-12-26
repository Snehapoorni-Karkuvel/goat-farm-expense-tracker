import { useEffect, useState } from 'react';
import { getTodayISO } from '../utils/format.js';

// Reusable form mapped to dbo.Expenses and dbo.Income with lookup categories from SQL Server.
export default function TransactionForm({
  expenseCategories,
  incomeCategories,
  editingTx,
  onSubmit,
  onCancelEdit,
  onAddCategory,
}) {
  const [type, setType] = useState('Expense');
  const [categoryId, setCategoryId] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [transactionDate, setTransactionDate] = useState(getTodayISO());
  const [ratePerKg, setRatePerKg] = useState('');
  const [goatQuantity, setGoatQuantity] = useState('');
  const [notes, setNotes] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const categories = type === 'Expense' ? expenseCategories : incomeCategories;

  // Keep a valid default CategoryID selected once lookup rows finish loading
  useEffect(() => {
    if (editingTx) return;
    const exists = categories.some((c) => String(c.categoryId) === String(categoryId));
    if (!exists && categories.length > 0) {
      setCategoryId(String(categories[0].categoryId));
    }
  }, [categories, categoryId, editingTx]);

  // Refill form when clicking Edit on a ledger row
  useEffect(() => {
    if (editingTx) {
      setType(editingTx.type);
      setCategoryId(String(editingTx.categoryId));
      setTotalAmount(String(editingTx.totalAmount));
      setTransactionDate(editingTx.transactionDate);
      setRatePerKg(editingTx.ratePerKg != null ? String(editingTx.ratePerKg) : '');
      setGoatQuantity(editingTx.goatQuantity != null ? String(editingTx.goatQuantity) : '');
      setNotes(editingTx.notes ?? '');
      setShowNewCategory(false);
      setError('');
    }
  }, [editingTx]);

  function handleTypeSwitch(nextType) {
    if (editingTx) return; // Don't move an existing row between Expenses and Income tables
    setType(nextType);
    const list = nextType === 'Expense' ? expenseCategories : incomeCategories;
    setCategoryId(list.length > 0 ? String(list[0].categoryId) : '');
    setShowNewCategory(false);
    setError('');
  }

  function resetForm() {
    setTotalAmount('');
    setRatePerKg('');
    setGoatQuantity('');
    setNotes('');
    setTransactionDate(getTodayISO());
    setError('');
  }

  async function handleCreateCategory() {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    setError('');
    try {
      const created = await onAddCategory(type, trimmed);
      setCategoryId(String(created.categoryId));
      setNewCategoryName('');
      setShowNewCategory(false);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const parsedAmount = Number(totalAmount);
    if (type === 'Expense' && (!parsedAmount || parsedAmount <= 0)) {
      setError('Expense amount must be greater than 0.');
      return;
    }
    if (type === 'Income' && (Number.isNaN(parsedAmount) || parsedAmount < 0)) {
      setError('Income amount cannot be negative.');
      return;
    }
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }

    const parsedRate = ratePerKg.trim() === '' ? null : Number(ratePerKg);
    const parsedQty = goatQuantity.trim() === '' ? null : Number(goatQuantity);

    if (parsedRate !== null && parsedRate <= 0) {
      setError('Rate per kg must be greater than 0.');
      return;
    }
    if (parsedQty !== null && parsedQty <= 0) {
      setError('Number of goats must be greater than 0 (or leave blank).');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        type,
        categoryId: Number(categoryId),
        totalAmount: parsedAmount,
        transactionDate,
        ratePerKg: parsedRate,
        goatQuantity: parsedQty,
        notes: notes.trim() || null,
      });
      if (!editingTx) {
        resetForm();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card form-card">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
        }}
      >
        <h3 style={{ fontSize: 16, fontWeight: 700 }}>
          {editingTx ? `Edit ${editingTx.type}` : 'Add Expense or Income'}
        </h3>
        {editingTx && (
          <button
            className="btn btn-ghost btn-sm"
            type="button"
            onClick={() => {
              onCancelEdit();
              resetForm();
            }}
          >
            Cancel
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="segmented" role="group" aria-label="Entry type">
          <button
            type="button"
            disabled={Boolean(editingTx) && editingTx.type !== 'Expense'}
            className={type === 'Expense' ? 'active-expense' : ''}
            onClick={() => handleTypeSwitch('Expense')}
          >
            − Expense
          </button>
          <button
            type="button"
            disabled={Boolean(editingTx) && editingTx.type !== 'Income'}
            className={type === 'Income' ? 'active-income' : ''}
            onClick={() => handleTypeSwitch('Income')}
          >
            + Income
          </button>
        </div>

        <div className="field">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
            <label htmlFor="tx-category" style={{ marginBottom: 0 }}>
              Category
            </label>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: '2px 6px', fontSize: 12 }}
              onClick={() => setShowNewCategory((prev) => !prev)}
            >
              {showNewCategory ? 'Cancel' : '+ New category'}
            </button>
          </div>

          <select
            id="tx-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            {categories.map((cat) => (
              <option key={cat.categoryId} value={cat.categoryId}>
                {cat.categoryName}
              </option>
            ))}
          </select>

          {showNewCategory && (
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <input
                type="text"
                placeholder={`New ${type.toLowerCase()} category`}
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCreateCategory}
              >
                Add
              </button>
            </div>
          )}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="tx-amount">Total Amount (₹) *</label>
            <input
              id="tx-amount"
              type="number"
              min={type === 'Expense' ? '0.01' : '0'}
              step="0.01"
              placeholder="e.g., 4500"
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="tx-date">Date *</label>
            <input
              id="tx-date"
              type="date"
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="tx-qty">
              {type === 'Expense' ? 'Goats Bought (opt.)' : 'Goats Sold (opt.)'}
            </label>
            <input
              id="tx-qty"
              type="number"
              min="1"
              step="1"
              placeholder="e.g., 5"
              value={goatQuantity}
              onChange={(e) => setGoatQuantity(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="tx-rate">Rate / kg ₹ (opt.)</label>
            <input
              id="tx-rate"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="e.g., 320"
              value={ratePerKg}
              onChange={(e) => setRatePerKg(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="tx-notes">Notes (optional)</label>
          <input
            id="tx-notes"
            type="text"
            placeholder="Buyer name, feed type, details..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <button
          className="btn btn-primary"
          style={{ width: '100%' }}
          disabled={saving}
          type="submit"
        >
          {saving
            ? 'Saving...'
            : editingTx
              ? `Update ${editingTx.type}`
              : type === 'Expense'
                ? 'Add Expense'
                : 'Add Income'}
        </button>
      </form>
    </div>
  );
}
