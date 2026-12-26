// Navbar receives props from App:
// - onGoHome: called when the user clicks the brand logo
// - onCreateBatch: called when the user clicks "+ New Batch"
export default function Navbar({ onGoHome, onCreateBatch }) {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button className="brand" onClick={onGoHome} type="button">
          <div className="brand-mark" aria-hidden="true">🐐</div>
          <div>
            <div className="brand-title">Goat Farm Ledger</div>
            <div className="brand-subtitle">Batch &amp; expense tracker</div>
          </div>
        </button>

        <button className="btn btn-primary" onClick={onCreateBatch} type="button">
          + New Batch
        </button>
      </div>
    </header>
  );
}
