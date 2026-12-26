import { useCallback, useEffect, useState } from 'react';
import {
  addTransaction,
  createBatch,
  createExpenseCategory,
  createIncomeCategory,
  deleteBatch,
  deleteTransaction,
  getBatchDetail,
  getBatches,
  getDashboard,
  getExpenseCategories,
  getIncomeCategories,
  updateBatch,
  updateDeceasedCount,
  updateTransaction,
} from './api/goatFarmApi.js';
import Navbar from './components/Navbar.jsx';
import SummaryCards from './components/SummaryCards.jsx';
import BatchList from './components/BatchList.jsx';
import BatchDetail from './components/BatchDetail.jsx';
import BatchModal from './components/BatchModal.jsx';
import GoatCountModal from './components/GoatCountModal.jsx';

export default function App() {
  const [summary, setSummary] = useState(null);
  const [batches, setBatches] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [incomeCategories, setIncomeCategories] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditBatchModal, setShowEditBatchModal] = useState(false);
  const [showDeceasedModal, setShowDeceasedModal] = useState(false);

  const loadOverview = useCallback(async () => {
    const [dashboardData, batchList] = await Promise.all([getDashboard(), getBatches()]);
    setSummary(dashboardData);
    setBatches(batchList);
  }, []);

  const loadCategories = useCallback(async () => {
    const [expCats, incCats] = await Promise.all([getExpenseCategories(), getIncomeCategories()]);
    setExpenseCategories(expCats);
    setIncomeCategories(incCats);
  }, []);

  useEffect(() => {
    async function init() {
      try {
        setError('');
        await Promise.all([loadOverview(), loadCategories()]);
      } catch (err) {
        setError(`Could not connect to API: ${err.message}`);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [loadOverview, loadCategories]);

  async function handleSelectBatch(batchId) {
    setError('');
    setLoading(true);
    try {
      const detail = await getBatchDetail(batchId);
      setSelectedBatch(detail);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoHome() {
    setSelectedBatch(null);
    setError('');
    try {
      await loadOverview();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateBatch(payload) {
    const created = await createBatch(payload);
    setShowCreateModal(false);
    await loadOverview();
    setSelectedBatch(created);
  }

  async function handleUpdateBatch(payload) {
    const updated = await updateBatch(selectedBatch.id, payload);
    setShowEditBatchModal(false);
    setSelectedBatch(updated);
    await loadOverview();
  }

  async function handleUpdateDeceased(deceasedCount) {
    const updated = await updateDeceasedCount(selectedBatch.id, deceasedCount);
    setShowDeceasedModal(false);
    setSelectedBatch(updated);
    await loadOverview();
  }

  async function handleDeleteBatch(batchId) {
    await deleteBatch(batchId);
    setSelectedBatch(null);
    await loadOverview();
  }

  async function handleAddTransaction(batchId, payload) {
    const updated = await addTransaction(batchId, payload);
    setSelectedBatch(updated);
    await loadOverview();
  }

  async function handleUpdateTransaction(batchId, type, txId, payload) {
    const updated = await updateTransaction(batchId, type, txId, payload);
    setSelectedBatch(updated);
    await loadOverview();
  }

  async function handleDeleteTransaction(batchId, type, txId) {
    const updated = await deleteTransaction(batchId, type, txId);
    setSelectedBatch(updated);
    await loadOverview();
  }

  async function handleAddCategory(type, categoryName) {
    if (type === 'Expense') {
      const created = await createExpenseCategory(categoryName);
      await loadCategories();
      return created;
    }
    const created = await createIncomeCategory(categoryName);
    await loadCategories();
    return created;
  }

  return (
    <div className="app-shell">
      <Navbar onGoHome={handleGoHome} onCreateBatch={() => setShowCreateModal(true)} />

      <main className="main-content">
        <div className="container">
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <div className="loading-state">Loading farm data...</div>
          ) : selectedBatch ? (
            <BatchDetail
              batch={selectedBatch}
              expenseCategories={expenseCategories}
              incomeCategories={incomeCategories}
              onBack={handleGoHome}
              onEditBatch={() => setShowEditBatchModal(true)}
              onEditDeceased={() => setShowDeceasedModal(true)}
              onDeleteBatch={handleDeleteBatch}
              onAddTransaction={handleAddTransaction}
              onUpdateTransaction={handleUpdateTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onAddCategory={handleAddCategory}
            />
          ) : (
            <>
              <SummaryCards summary={summary} />
              <BatchList
                batches={batches}
                onSelectBatch={handleSelectBatch}
                onCreateBatch={() => setShowCreateModal(true)}
              />
            </>
          )}
        </div>
      </main>

      <footer className="footer-note">
        Goat Farm Ledger · React + .NET Core + SQL Server Express (localhost\SQLEXPRESS → GoatFarmDb)
      </footer>

      {showCreateModal && (
        <BatchModal
          onClose={() => setShowCreateModal(false)}
          onSave={handleCreateBatch}
        />
      )}

      {showEditBatchModal && selectedBatch && (
        <BatchModal
          initialBatch={selectedBatch}
          onClose={() => setShowEditBatchModal(false)}
          onSave={handleUpdateBatch}
        />
      )}

      {showDeceasedModal && selectedBatch && (
        <GoatCountModal
          batch={selectedBatch}
          onClose={() => setShowDeceasedModal(false)}
          onSave={handleUpdateDeceased}
        />
      )}
    </div>
  );
}
