import { daysSince, formatDate, formatINR } from '../utils/format.js';

export default function BatchList({ batches, onSelectBatch, onCreateBatch }) {
  return (
    <section>
      <div className="section-header">
        <div>
          <h1 className="section-title">Your Batches</h1>
          <p className="section-subtitle">
            Select a batch to view goat counts, record expenses, and track income.
          </p>
        </div>
      </div>

      {batches.length === 0 ? (
        <div className="card empty-state">
          <h3>No batches yet</h3>
          <p>
            Create your first goat batch by entering its name and start date. Goat counts
            will update automatically as you record purchases and sales.
          </p>
          <button className="btn btn-primary" onClick={onCreateBatch} type="button">
            + Create First Batch
          </button>
        </div>
      ) : (
        <div className="batch-grid">
          {batches.map((batch) => {
            const net = batch.netProfit;
            const ageDays = daysSince(batch.startDate);

            return (
              <article
                key={batch.id}
                className="card batch-card"
                onClick={() => onSelectBatch(batch.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectBatch(batch.id);
                  }
                }}
              >
                <div className="batch-card-top">
                  <div>
                    <h2 className="batch-card-name">{batch.name}</h2>
                    <p className="batch-card-date">
                      Started {formatDate(batch.startDate)} · Day {ageDays}
                    </p>
                  </div>
                  <span className={`pill num ${net >= 0 ? 'pill-income' : 'pill-expense'}`}>
                    {net >= 0 ? '+' : ''}
                    {formatINR(net)}
                  </span>
                </div>

                <div className="goat-mini-stats">
                  <div>
                    <div className="mini-stat-label">Remaining</div>
                    <div className="mini-stat-value num">{batch.currentGoatCount}</div>
                  </div>
                  <div>
                    <div className="mini-stat-label">Bought</div>
                    <div className="mini-stat-value num">{batch.boughtGoatCount}</div>
                  </div>
                  <div>
                    <div className="mini-stat-label">Sold</div>
                    <div className="mini-stat-value num text-amber">{batch.soldGoatCount}</div>
                  </div>
                </div>

                <div className="batch-money-row">
                  <span>
                    Expense:{' '}
                    <strong className="num text-expense">{formatINR(batch.totalExpenses)}</strong>
                  </span>
                  <span>
                    Income:{' '}
                    <strong className="num text-income">{formatINR(batch.totalIncome)}</strong>
                  </span>
                </div>

                <div className="batch-card-footer">
                  <span>
                    {batch.transactionCount}{' '}
                    {batch.transactionCount === 1 ? 'entry' : 'entries'}
                  </span>
                  <span>Open batch →</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
