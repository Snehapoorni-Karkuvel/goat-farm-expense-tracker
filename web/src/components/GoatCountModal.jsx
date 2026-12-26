import { useEffect, useState } from 'react';

// Modal for updating DeceasedGoatCount on dbo.Batch.
// Bought comes from dbo.Expenses, Sold comes from dbo.Income, and Remaining is calculated live.
export default function GoatCountModal({ batch, onClose, onSave }) {
  const [deceased, setDeceased] = useState(String(batch.deceasedGoatCount));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const parsedDeceased = Number(deceased) || 0;
  const remaining = batch.boughtGoatCount - batch.soldGoatCount - parsedDeceased;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (parsedDeceased < 0) {
      setError('Deceased count cannot be negative.');
      return;
    }

    if (remaining < 0) {
      setError(`Deceased + sold cannot exceed goats bought (${batch.boughtGoatCount}).`);
      return;
    }

    setSaving(true);
    try {
      await onSave(parsedDeceased);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="goat-modal-title">
        <div className="modal-header">
          <h2 className="modal-title" id="goat-modal-title">
            Update Deceased Goats
          </h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} type="button" aria-label="Close">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert alert-error">{error}</div>}

            <div className="field-row" style={{ marginBottom: 14 }}>
              <div className="goat-stat-box">
                <div className="label">Goats Bought</div>
                <div className="value num" style={{ fontSize: 22 }}>{batch.boughtGoatCount}</div>
                <div className="hint">From Expenses</div>
              </div>
              <div className="goat-stat-box">
                <div className="label">Goats Sold</div>
                <div className="value num text-amber" style={{ fontSize: 22 }}>{batch.soldGoatCount}</div>
                <div className="hint">From Income</div>
              </div>
            </div>

            <div className="field">
              <label htmlFor="gc-deceased">Deceased Goat Count</label>
              <input
                id="gc-deceased"
                type="number"
                min="0"
                step="1"
                value={deceased}
                onChange={(e) => setDeceased(e.target.value)}
                autoFocus
              />
            </div>

            <div
              className="formula-preview"
              style={
                remaining < 0
                  ? { background: '#fcebed', borderColor: '#f2c4ca', color: '#b42336' }
                  : undefined
              }
            >
              <span>Remaining (Bought − Sold − Deceased)</span>
              <strong className="num">{remaining}</strong>
            </div>
          </div>

          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={onClose} type="button">
              Cancel
            </button>
            <button className="btn btn-primary" disabled={saving || remaining < 0} type="submit">
              {saving ? 'Saving...' : 'Save Count'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
