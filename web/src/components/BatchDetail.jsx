import { useState } from 'react';
import { daysSince, formatDate, formatINR } from '../utils/format.js';
import TransactionForm from './TransactionForm.jsx';

export default function BatchDetail({
  batch,
  expenseCategories,
  incomeCategories,
  onBack,
  onEditBatch,
  onEditDeceased,
  onDeleteBatch,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onAddCategory,
}) {
  const [filter, setFilter] = useState('All'); // 'All' | 'Expense' | 'Income'
  const [editingTx, setEditingTx] = useState(null);
  const [banner, setBanner] = useState('');
  const [confirmDeleteBatch, setConfirmDeleteBatch] = useState(false);

  const filteredTransactions = batch.transactions.filter((tx) =>
    filter === 'All' ? true : tx.type === filter
  );
  const expenseCount = batch.transactions.filter((t) => t.type === 'Expense').length;
  const incomeCount = batch.transactions.filter((t) => t.type === 'Income').length;

  const totalFlow = batch.totalIncome + batch.totalExpenses;
  const incomePct = totalFlow > 0 ? Math.round((batch.totalIncome / totalFlow) * 100) : 0;
  const expensePct = totalFlow > 0 ? 100 - incomePct : 0;

  async function handleFormSubmit(payload) {
    setBanner('');
    if (editingTx) {
      await onUpdateTransaction(batch.id, editingTx.type, editingTx.id, payload);
      setEditingTx(null);
      setBanner(`${editingTx.type} updated.`);
    } else {
      await onAddTransaction(batch.id, payload);
      setBanner(`${payload.type} added to ${batch.name}.`);
    }
  }

  async function handleDeleteTx(tx) {
    if (
      !window.confirm(
        `Delete this ${tx.type.toLowerCase()} (${tx.categoryName} — ${formatINR(tx.totalAmount)})?`
      )
    ) {
      return;
    }
    setBanner('');
    if (editingTx?.type === tx.type && editingTx?.id === tx.id) {
      setEditingTx(null);
    }
    await onDeleteTransaction(batch.id, tx.type, tx.id);
    setBanner('Entry deleted.');
  }

  return (
    <div>
      <div className="back-link">
        <button className="btn btn-ghost btn-sm" onClick={onBack} type="button">
          ← All Batches
        </button>
      </div>

      <div className="detail-header">
        <div>
          <h1 className="detail-title">{batch.name}</h1>
          <div className="detail-meta">
            <span>Started {formatDate(batch.startDate)}</span>
            <span className="pill pill-neutral">Day {daysSince(batch.startDate)}</span>
            <span className={`pill num ${batch.netProfit >= 0 ? 'pill-income' : 'pill-expense'}`}>
              {batch.netProfit >= 0 ? 'Profit: +' : 'Loss: '}
              {formatINR(batch.netProfit)}
            </span>
          </div>
          {batch.notes && <p className="detail-notes">{batch.notes}</p>}
        </div>

        <div className="detail-actions">
          <button className="btn btn-secondary btn-sm" onClick={onEditBatch} type="button">
            Edit Batch
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => setConfirmDeleteBatch(true)}
            type="button"
          >
            Delete Batch
          </button>
        </div>
      </div>

      {banner && <div className="alert alert-success">{banner}</div>}

      {/* Goat Population Breakdown */}
      <section className="card goat-panel" aria-label="Goat counts">
        <div className="goat-panel-head">
          <div>
            <h2 className="goat-panel-title">Goat Count Summary</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Remaining = Goats Bought (from Expenses) − Goats Sold (from Income) − Deceased
            </p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onEditDeceased} type="button">
            Update Deceased Count
          </button>
        </div>

        <div className="goat-stats-grid" style={{ gridTemplateColumns: '1.3fr repeat(3, 1fr)' }}>
          <div className="goat-stat-box highlight">
            <div className="label">Remaining Goats</div>
            <div className="value num">{batch.currentGoatCount}</div>
            <div className="hint">Stored in dbo.Batch.GoatCount</div>
          </div>

          <div className="goat-stat-box">
            <div className="label">Bought</div>
            <div className="value num text-income">{batch.boughtGoatCount}</div>
            <div className="hint">From dbo.Expenses</div>
          </div>

          <div className="goat-stat-box">
            <div className="label">Sold</div>
            <div className="value num text-amber">{batch.soldGoatCount}</div>
            <div className="hint">From dbo.Income</div>
          </div>

          <div className="goat-stat-box">
            <div className="label">Deceased</div>
            <div className="value num text-expense">{batch.deceasedGoatCount}</div>
            <div className="hint">Losses recorded</div>
          </div>
        </div>
      </section>

      {/* Financial Summary */}
      <section className="finance-grid" aria-label="Batch financials">
        <div className="card finance-card">
          <div className="kpi-label">Total Income</div>
          <div className="kpi-value num text-income">{formatINR(batch.totalIncome)}</div>
          <div className="kpi-sub">
            {incomeCount} {incomeCount === 1 ? 'income entry' : 'income entries'}
          </div>
        </div>

        <div className="card finance-card">
          <div className="kpi-label">Total Expenses</div>
          <div className="kpi-value num text-expense">{formatINR(batch.totalExpenses)}</div>
          <div className="kpi-sub">
            {expenseCount} {expenseCount === 1 ? 'expense entry' : 'expense entries'}
          </div>
        </div>

        <div className="card finance-card">
          <div className="kpi-label">Net Profit / Loss</div>
          <div className={`kpi-value num ${batch.netProfit >= 0 ? 'text-income' : 'text-expense'}`}>
            {batch.netProfit >= 0 ? '+' : ''}
            {formatINR(batch.netProfit)}
          </div>
          <div className="ratio-bar" title={`Income ${incomePct}% / Expense ${expensePct}%`}>
            <div className="ratio-income" style={{ width: `${incomePct}%` }} />
            <div className="ratio-expense" style={{ width: `${expensePct}%` }} />
          </div>
        </div>
      </section>

      {/* Form + Ledger Split */}
      <div className="detail-split">
        <TransactionForm
          expenseCategories={expenseCategories}
          incomeCategories={incomeCategories}
          editingTx={editingTx}
          onSubmit={handleFormSubmit}
          onCancelEdit={() => setEditingTx(null)}
          onAddCategory={onAddCategory}
        />

        <section className="card ledger-card" aria-label="Transaction history">
          <div className="ledger-top">
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>
              Expenses &amp; Income ({batch.transactions.length})
            </h3>
            <div className="tabs" role="tablist">
              {[
                { key: 'All', label: `All (${batch.transactions.length})` },
                { key: 'Expense', label: `Expenses (${expenseCount})` },
                { key: 'Income', label: `Income (${incomeCount})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  role="tab"
                  aria-selected={filter === tab.key}
                  type="button"
                  className={`tab ${filter === tab.key ? 'active' : ''}`}
                  onClick={() => setFilter(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="empty-state" style={{ padding: '32px 16px' }}>
              <h3>No {filter === 'All' ? 'entries' : `${filter.toLowerCase()} entries`} yet</h3>
              <p style={{ marginBottom: 0 }}>
                Use the form on the left to record expenses or income for this batch.
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Category &amp; Details</th>
                    <th className="right">Amount</th>
                    <th className="right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((tx) => (
                    <tr key={`${tx.type}-${tx.id}`}>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                        {formatDate(tx.transactionDate)}
                      </td>
                      <td>
                        <span
                          className={`pill ${tx.type === 'Income' ? 'pill-income' : 'pill-expense'}`}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {tx.categoryName}{' '}
                          {tx.goatQuantity > 0 && (
                            <span className="pill pill-amber" style={{ marginLeft: 4 }}>
                              {tx.goatQuantity} {tx.goatQuantity === 1 ? 'goat' : 'goats'}
                            </span>
                          )}
                          {tx.ratePerKg > 0 && (
                            <span className="pill pill-neutral" style={{ marginLeft: 4 }}>
                              {formatINR(tx.ratePerKg)}/kg
                            </span>
                          )}
                        </div>
                        {tx.notes && <div className="tx-desc">{tx.notes}</div>}
                      </td>
                      <td
                        className={`right num ${
                          tx.type === 'Income' ? 'text-income' : 'text-expense'
                        }`}
                        style={{ fontWeight: 700, whiteSpace: 'nowrap' }}
                      >
                        {tx.type === 'Income' ? '+' : '−'}
                        {formatINR(tx.totalAmount)}
                      </td>
                      <td className="right">
                        <div className="tx-actions">
                          <button
                            className="btn btn-ghost btn-sm"
                            type="button"
                            onClick={() => setEditingTx(tx)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            type="button"
                            style={{ color: 'var(--expense)' }}
                            onClick={() => handleDeleteTx(tx)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Delete Batch Confirmation Modal */}
      {confirmDeleteBatch && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteBatch(false);
          }}
        >
          <div className="modal" role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2 className="modal-title">Delete Batch?</h2>
              <button
                className="btn btn-ghost btn-sm"
                type="button"
                onClick={() => setConfirmDeleteBatch(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                Are you sure you want to delete <strong>{batch.name}</strong> and all{' '}
                <strong>{batch.transactions.length}</strong> of its expense/income records? This
                cannot be undone.
              </p>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => setConfirmDeleteBatch(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger-solid"
                type="button"
                onClick={async () => {
                  setConfirmDeleteBatch(false);
                  await onDeleteBatch(batch.id);
                }}
              >
                Yes, Delete Batch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
