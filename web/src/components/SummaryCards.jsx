import { formatINR } from '../utils/format.js';

// SummaryCards is a "presentational" component: it holds no state of its own.
// It simply receives the `summary` object as a prop and renders 5 KPI cards.
export default function SummaryCards({ summary }) {
  if (!summary) return null;

  const net = summary.netProfit;

  return (
    <section className="summary-grid" aria-label="Farm-wide summary">
      <div className="card kpi-card">
        <div className="kpi-label">Active Goats</div>
        <div className="kpi-value num">{summary.totalCurrentGoats}</div>
        <div className="kpi-sub">
          Across {summary.totalBatches} {summary.totalBatches === 1 ? 'batch' : 'batches'}
        </div>
      </div>

      <div className="card kpi-card">
        <div className="kpi-label">Goats Sold</div>
        <div className="kpi-value num text-amber">{summary.totalSoldGoats}</div>
        <div className="kpi-sub">
          {summary.totalDeceasedGoats > 0
            ? `${summary.totalDeceasedGoats} deceased`
            : 'No losses recorded'}
        </div>
      </div>

      <div className="card kpi-card">
        <div className="kpi-label">Total Expenses</div>
        <div className="kpi-value num text-expense">{formatINR(summary.totalExpenses)}</div>
        <div className="kpi-sub">Feed, purchase, vet &amp; more</div>
      </div>

      <div className="card kpi-card">
        <div className="kpi-label">Total Income</div>
        <div className="kpi-value num text-income">{formatINR(summary.totalIncome)}</div>
        <div className="kpi-sub">Sales, milk &amp; manure</div>
      </div>

      <div className="card kpi-card">
        <div className="kpi-label">Net Profit / Loss</div>
        <div className={`kpi-value num ${net >= 0 ? 'text-income' : 'text-expense'}`}>
          {net >= 0 ? '+' : ''}
          {formatINR(net)}
        </div>
        <div className="kpi-sub">{net >= 0 ? 'In profit overall' : 'Investment in progress'}</div>
      </div>
    </section>
  );
}
