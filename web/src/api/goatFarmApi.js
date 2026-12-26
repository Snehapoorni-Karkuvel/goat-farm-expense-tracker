// All calls to our .NET Core API live here.

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.error || `Request failed (${response.status})`;
    throw new Error(message);
  }

  return data;
}

export function getExpenseCategories() {
  return request('/api/categories/expenses');
}

export function getIncomeCategories() {
  return request('/api/categories/income');
}

export function createExpenseCategory(categoryName) {
  return request('/api/categories/expenses', {
    method: 'POST',
    body: JSON.stringify({ categoryName }),
  });
}

export function createIncomeCategory(categoryName) {
  return request('/api/categories/income', {
    method: 'POST',
    body: JSON.stringify({ categoryName }),
  });
}

export function getDashboard() {
  return request('/api/dashboard');
}

export function getBatches() {
  return request('/api/batches');
}

export function getBatchDetail(batchId) {
  return request(`/api/batches/${batchId}`);
}

export function createBatch(payload) {
  return request('/api/batches', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateBatch(batchId, payload) {
  return request(`/api/batches/${batchId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function updateDeceasedCount(batchId, deceasedGoatCount) {
  return request(`/api/batches/${batchId}/deceased`, {
    method: 'PATCH',
    body: JSON.stringify({ deceasedGoatCount }),
  });
}

export function deleteBatch(batchId) {
  return request(`/api/batches/${batchId}`, {
    method: 'DELETE',
  });
}

export function addTransaction(batchId, payload) {
  return request(`/api/batches/${batchId}/transactions`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateTransaction(batchId, type, txId, payload) {
  return request(`/api/batches/${batchId}/transactions/${type}/${txId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteTransaction(batchId, type, txId) {
  return request(`/api/batches/${batchId}/transactions/${type}/${txId}`, {
    method: 'DELETE',
  });
}
