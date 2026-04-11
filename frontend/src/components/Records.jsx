import React, { useEffect, useMemo, useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/client';

const formatAmount = (amount) => Number(amount || 0).toLocaleString('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const Records = ({ currentUser }) => {
  const [records, setRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [createError, setCreateError] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [recordForm, setRecordForm] = useState({
    amount: '',
    type: 'expense',
    category: '',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    category: '',
    minAmount: '',
    maxAmount: '',
  });

  const [editingRecordId, setEditingRecordId] = useState(null);
  const [editForm, setEditForm] = useState({
    amount: '',
    type: 'expense',
    category: '',
    date: '',
    notes: '',
  });
  const [editError, setEditError] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  const loadRecords = async () => {
    setIsLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      params.set('limit', '50');

      if (filters.startDate) params.set('startDate', filters.startDate);
      if (filters.endDate) params.set('endDate', filters.endDate);
      if (filters.category) params.set('category', filters.category.trim());
      if (filters.minAmount) params.set('minAmount', String(filters.minAmount));
      if (filters.maxAmount) params.set('maxAmount', String(filters.maxAmount));

      const response = await apiClient.get(`/records?${params.toString()}`);
      const payload = response?.data?.data;
      setRecords(Array.isArray(payload) ? payload : []);
    } catch (fetchError) {
      setError(getApiErrorMessage(fetchError, 'Failed to load records.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  const handleCreateChange = (event) => {
    const { name, value } = event.target;
    setRecordForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleCreateRecord = async (event) => {
    event.preventDefault();
    setCreateError('');
    setCreateSuccess('');
    setIsCreating(true);

    try {
      await apiClient.post('/records', {
        amount: Number(recordForm.amount),
        type: recordForm.type,
        category: recordForm.category,
        date: recordForm.date,
        notes: recordForm.notes,
      });

      setCreateSuccess('Record created successfully.');
      setRecordForm({
        amount: '',
        type: 'expense',
        category: '',
        date: new Date().toISOString().slice(0, 10),
        notes: '',
      });
      await loadRecords();
    } catch (createRecordError) {
      setCreateError(getApiErrorMessage(createRecordError, 'Failed to create record.'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleApplyFilters = (event) => {
    event.preventDefault();
    loadRecords();
  };

  const startEditRecord = (record) => {
    setEditError('');
    setEditingRecordId(record._id);
    setEditForm({
      amount: String(record.amount ?? ''),
      type: record.type || 'expense',
      category: record.category || '',
      date: record.date ? new Date(record.date).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      notes: record.notes || '',
    });
  };

  const cancelEditRecord = () => {
    setEditingRecordId(null);
    setEditForm({
      amount: '',
      type: 'expense',
      category: '',
      date: '',
      notes: '',
    });
    setEditError('');
  };

  const handleEditChange = (event) => {
    const { name, value } = event.target;
    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!editingRecordId) return;
    setIsSavingEdit(true);
    setEditError('');

    try {
      await apiClient.patch(`/records/${editingRecordId}`, {
        amount: Number(editForm.amount),
        type: editForm.type,
        category: editForm.category,
        date: editForm.date,
        notes: editForm.notes,
      });

      await loadRecords();
      cancelEditRecord();
    } catch (updateError) {
      setEditError(getApiErrorMessage(updateError, 'Failed to update record.'));
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteRecord = async (recordId) => {
    if (!recordId) return;
    const confirmed = window.confirm('Delete this record? This action cannot be undone.');
    if (!confirmed) return;

    try {
      await apiClient.delete(`/records/${recordId}`);
      setRecords((previous) => previous.filter((record) => record._id !== recordId));
    } catch (deleteError) {
      setError(getApiErrorMessage(deleteError, 'Failed to delete record.'));
    }
  };

  const handleResetFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      category: '',
      minAmount: '',
      maxAmount: '',
    });
    loadRecords();
  };

  const handleExportCsv = () => {
    if (!records.length) {
      return;
    }

    const header = ['Date', 'Type', 'Category', 'Amount', 'Notes'];
    const rows = records.map((record) => [
      new Date(record.date).toISOString().slice(0, 10),
      record.type,
      record.category,
      record.amount,
      (record.notes || '').replace(/"/g, '""'),
    ]);

    const csv = [
      header.join(','),
      ...rows.map((row) => row.map((value) => `"${String(value ?? '')}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'records-export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const totalByType = useMemo(() => {
    return records.reduce(
      (accumulator, record) => {
        const amount = Number(record.amount || 0);
        if (record.type === 'income') accumulator.income += amount;
        if (record.type === 'expense') accumulator.expense += amount;
        return accumulator;
      },
      { income: 0, expense: 0 }
    );
  }, [records]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-900 text-white p-7 md:p-10 shadow-xl shadow-slate-900/25">
        <p className="text-xs uppercase tracking-[0.18em] text-indigo-200">Financial Data</p>
        <h1 className="text-3xl md:text-4xl font-bold mt-2">Records</h1>
        <p className="text-slate-200 mt-3 max-w-2xl">
          {isAdmin ? 'Create and manage income or expense entries.' : `Read-only list for ${currentUser?.role} role.`}
        </p>
      </section>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      {editError && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">{editError}</div>
      )}

      {isAdmin && (
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Create Financial Record</h2>

          {createError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{createError}</div>
          )}
          {createSuccess && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{createSuccess}</div>
          )}

          <form onSubmit={handleCreateRecord} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="amount" className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2">Amount</label>
              <input
                id="amount"
                name="amount"
                type="number"
                step="0.01"
                min="0"
                value={recordForm.amount}
                onChange={handleCreateChange}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600"
                required
              />
            </div>

            <div>
              <label htmlFor="type" className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2">Type</label>
              <select
                id="type"
                name="type"
                value={recordForm.type}
                onChange={handleCreateChange}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600"
              >
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>

            <div>
              <label htmlFor="category" className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2">Category</label>
              <input
                id="category"
                name="category"
                type="text"
                value={recordForm.category}
                onChange={handleCreateChange}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600"
                required
              />
            </div>

            <div>
              <label htmlFor="date" className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2">Date</label>
              <input
                id="date"
                name="date"
                type="date"
                value={recordForm.date}
                onChange={handleCreateChange}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600"
                required
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="notes" className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2">Notes</label>
              <textarea
                id="notes"
                name="notes"
                value={recordForm.notes}
                onChange={handleCreateChange}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600"
                rows={3}
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={isCreating}
                className="py-3 px-5 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 transition-colors disabled:opacity-70"
              >
                {isCreating ? 'Creating...' : 'Create Record'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">Records</h2>
            <div className="flex flex-wrap gap-2 text-xs text-slate-600">
              <span className="px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                Income: ${formatAmount(totalByType.income)}
              </span>
              <span className="px-2 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-100">
                Expense: ${formatAmount(totalByType.expense)}
              </span>
              <span className="px-2 py-1 rounded-full bg-slate-50 text-slate-700 border border-slate-100">
                Count: {records.length}
              </span>
            </div>
          </div>

          <form
            onSubmit={handleApplyFilters}
            className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs"
            aria-label="Filter records"
          >
            <div>
              <label htmlFor="startDate" className="block font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1">From</label>
              <input
                id="startDate"
                name="startDate"
                type="date"
                value={filters.startDate}
                onChange={handleFilterChange}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="endDate" className="block font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1">To</label>
              <input
                id="endDate"
                name="endDate"
                type="date"
                value={filters.endDate}
                onChange={handleFilterChange}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="category" className="block font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1">Category</label>
              <input
                id="category"
                name="category"
                type="text"
                value={filters.category}
                onChange={handleFilterChange}
                placeholder="Any"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="minAmount" className="block font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1">Min amount</label>
              <input
                id="minAmount"
                name="minAmount"
                type="number"
                min="0"
                step="0.01"
                value={filters.minAmount}
                onChange={handleFilterChange}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="maxAmount" className="block font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1">Max amount</label>
              <input
                id="maxAmount"
                name="maxAmount"
                type="number"
                min="0"
                step="0.01"
                value={filters.maxAmount}
                onChange={handleFilterChange}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
              />
            </div>
            <div className="md:col-span-5 flex flex-wrap gap-2 justify-end mt-1">
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-colors"
              >
                Reset
              </button>
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 transition-colors"
              >
                Apply filters
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-500 transition-colors"
                aria-label="Export current records as CSV"
              >
                Export CSV
              </button>
            </div>
          </form>
          <p className="text-[11px] text-slate-500">
            Tip: use the date, category, and amount filters to narrow down the table below. The CSV export respects the current filters.
          </p>
        </div>

        {isLoading ? (
          <p className="text-sm text-slate-600">Loading records...</p>
        ) : (
          <div className="space-y-3" aria-label="Financial records list">
            {records.map((record) => {
              const isEditing = editingRecordId === record._id;

              if (isEditing && isAdmin) {
                return (
                  <article
                    key={record._id}
                    className="p-4 border border-indigo-200 rounded-xl bg-indigo-50/60"
                    aria-label="Edit record"
                  >
                    <form onSubmit={handleSaveEdit} className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label
                          htmlFor="edit-amount"
                          className="block font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1"
                        >
                          Amount
                        </label>
                        <input
                          id="edit-amount"
                          name="amount"
                          type="number"
                          step="0.01"
                          min="0"
                          value={editForm.amount}
                          onChange={handleEditChange}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                          required
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="edit-type"
                          className="block font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1"
                        >
                          Type
                        </label>
                        <select
                          id="edit-type"
                          name="type"
                          value={editForm.type}
                          onChange={handleEditChange}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                        >
                          <option value="income">Income</option>
                          <option value="expense">Expense</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="edit-category"
                          className="block font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1"
                        >
                          Category
                        </label>
                        <input
                          id="edit-category"
                          name="category"
                          type="text"
                          value={editForm.category}
                          onChange={handleEditChange}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                          required
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="edit-date"
                          className="block font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1"
                        >
                          Date
                        </label>
                        <input
                          id="edit-date"
                          name="date"
                          type="date"
                          value={editForm.date}
                          onChange={handleEditChange}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                          required
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label
                          htmlFor="edit-notes"
                          className="block font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1"
                        >
                          Notes
                        </label>
                        <textarea
                          id="edit-notes"
                          name="notes"
                          value={editForm.notes}
                          onChange={handleEditChange}
                          rows={2}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                        />
                      </div>
                      <div className="md:col-span-2 flex flex-wrap gap-2 justify-end mt-1">
                        <button
                          type="button"
                          onClick={cancelEditRecord}
                          className="px-3 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSavingEdit}
                          className="px-3 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 transition-colors disabled:opacity-70"
                        >
                          {isSavingEdit ? 'Saving...' : 'Save changes'}
                        </button>
                      </div>
                    </form>
                  </article>
                );
              }

              return (
                <article
                  key={record._id}
                  className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] gap-3 items-center p-4 border border-slate-100 rounded-xl hover:border-slate-200 transition-colors"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{record.category}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {record.type === 'income' ? 'Income' : 'Expense'} |{' '}
                      {new Date(record.date).toLocaleDateString()}
                    </p>
                    {record.notes && (
                      <p className="text-xs text-slate-500 mt-1 truncate" title={record.notes}>
                        {record.notes}
                      </p>
                    )}
                  </div>
                  <p
                    className={`text-sm font-bold text-right ${record.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}
                  >
                    {record.type === 'income' ? '+' : '-'}${formatAmount(record.amount)}
                  </p>
                  {isAdmin && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 justify-end text-xs">
                      <button
                        type="button"
                        onClick={() => startEditRecord(record)}
                        className="px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-colors"
                        aria-label={`Edit record ${record.category}`}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRecord(record._id)}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-500 transition-colors"
                        aria-label={`Delete record ${record.category}`}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
            {records.length === 0 && (
              <p className="text-sm text-slate-600">
                No records found. If you are an admin, use the form above to create your first income or expense entry.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default Records;
