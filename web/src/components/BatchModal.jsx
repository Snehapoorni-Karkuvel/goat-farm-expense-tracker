import { useEffect, useState } from 'react';
import { getTodayISO } from '../utils/format.js';

// Reusable modal for creating or editing a batch.
// Goat counts come automatically from Expenses (GoatsBought) and Income (GoatsSold).
export default function BatchModal({ initialBatch = null, onClose, onSave }) {
  const isEditing = Boolean(initialBatch);

  const [name, setName] = useState(initialBatch?.name ?? '');
  const [startDate, setStartDate] = useState(initialBatch?.startDate ?? getTodayISO());
  const [notes, setNotes] = useState(initialBatch?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter a batch name.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        startDate,
        notes: notes.trim() || null,
      });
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
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="batch-modal-title">
        <div className="modal-header">
          <h2 className="modal-title" id="batch-modal-title">
            {isEditing ? 'Edit Batch' : 'Create New Batch'}
          </h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} type="button" aria-label="Close">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert alert-error">{error}</div>}

            <div className="field">
              <label htmlFor="batch-name">Batch Name *</label>
              <input
                id="batch-name"
                type="text"
                placeholder="e.g., Summer Batch 2027"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="field">
              <label htmlFor="batch-start-date">Start Date *</label>
              <input
                id="batch-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="batch-notes">Notes (optional)</label>
              <textarea
                id="batch-notes"
                rows="3"
                placeholder="Breed, shed number, target sale date..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {!isEditing && (
              <p style={{ marginTop: 12, fontSize: 12, color: 'var(--text-muted)' }}>
                Goat count starts at 0 and updates automatically when you add Goat Purchase
                expenses and Goat Sale income inside the batch.
              </p>
            )}
          </div>

          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={onClose} type="button">
              Cancel
            </button>
            <button className="btn btn-primary" disabled={saving} type="submit">
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Batch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
