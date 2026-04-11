import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient, { getApiErrorMessage } from '../api/client';
import SpendingCoach from './SpendingCoach';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const currency = (value) => {
  const amount = Number(value || 0);
  return amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const Dashboard = ({ currentUser }) => {
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [records, setRecords] = useState([]);
  const [userCount, setUserCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [whatIfIncomeDelta, setWhatIfIncomeDelta] = useState(10);
  const [whatIfExpenseDelta, setWhatIfExpenseDelta] = useState(5);
  const [isCoachOpen, setIsCoachOpen] = useState(false);

  const isUser = currentUser?.role === 'user';
  const isAdmin = currentUser?.role === 'admin';
  const canViewAnalytics = Boolean(currentUser);

  useEffect(() => {
    const loadDashboard = async () => {
      setIsLoading(true);
      setError('');

      try {
        const requests = [apiClient.get('/records?limit=10')];
        if (canViewAnalytics) {
          requests.push(apiClient.get('/dashboard/summary'));
          requests.push(apiClient.get('/dashboard/trends/monthly'));
        }
        if (isAdmin) {
          requests.push(apiClient.get('/users'));
        }

        const responses = await Promise.all(requests);
        let index = 0;

        const recordsResponse = responses[index++];
        const recordsData = recordsResponse?.data?.data;
        setRecords(Array.isArray(recordsData) ? recordsData : []);

        if (canViewAnalytics) {
          const summaryResponse = responses[index++];
          const trendsResponse = responses[index++];
          setSummary(summaryResponse?.data?.data || null);
          setTrends(Array.isArray(trendsResponse?.data?.data) ? trendsResponse.data.data : []);
        } else {
          setSummary(null);
          setTrends([]);
        }

        if (isAdmin) {
          const usersResponse = responses[index++];
          setUserCount(Array.isArray(usersResponse?.data?.data) ? usersResponse.data.data.length : 0);
        } else {
          setUserCount(0);
        }
      } catch (loadError) {
        setError(getApiErrorMessage(loadError, 'Failed to load dashboard data.'));
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboard();
  }, [canViewAnalytics, isAdmin]);

  const viewerSummary = useMemo(() => {
    const totals = records.reduce(
      (accumulator, record) => {
        const amount = Number(record.amount || 0);
        if (record.type === 'income') {
          accumulator.income += amount;
        } else if (record.type === 'expense') {
          accumulator.expense += amount;
        }
        return accumulator;
      },
      { income: 0, expense: 0 }
    );

    return {
      totalIncome: totals.income,
      totalExpenses: totals.expense,
      netBalance: totals.income - totals.expense,
    };
  }, [records]);

  const effectiveSummary = canViewAnalytics ? summary : viewerSummary;

  const categoryBreakdown = useMemo(() => {
    if (!records.length) return [];
    const totals = records.reduce((accumulator, record) => {
      const key = `${record.type}:${record.category}`;
      const amount = Number(record.amount || 0);
      if (!accumulator[key]) {
        accumulator[key] = {
          name: `${record.category} (${record.type})`,
          amount: 0,
        };
      }
      accumulator[key].amount += amount;
      return accumulator;
    }, {});
    return Object.values(totals);
  }, [records]);

  const monthlyChartData = useMemo(() => {
    if (!trends.length) return [];
    return trends.map((trend) => ({
      label: `${trend.month}/${trend.year}`,
      income: trend.income,
      expense: trend.expense,
      net: trend.net,
    }));
  }, [trends]);

  const projectedSummary = useMemo(() => {
    const baseIncome = Number(effectiveSummary?.totalIncome || 0);
    const baseExpenses = Number(effectiveSummary?.totalExpenses || 0);

    const adjustedIncome = baseIncome * (1 + whatIfIncomeDelta / 100);
    const adjustedExpenses = baseExpenses * (1 + whatIfExpenseDelta / 100);

    return {
      income: adjustedIncome,
      expenses: adjustedExpenses,
      net: adjustedIncome - adjustedExpenses,
    };
  }, [effectiveSummary, whatIfIncomeDelta, whatIfExpenseDelta]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-900 text-white p-7 md:p-10 shadow-xl shadow-slate-900/25">
        <p className="text-xs uppercase tracking-[0.18em] text-cyan-200">Overview</p>
        <h1 className="text-3xl md:text-4xl font-bold mt-2">Dashboard</h1>
        <p className="text-slate-200 mt-3 max-w-2xl">
          {isAdmin
            ? 'Admin dashboard: manage records, users, and review key metrics.'
            : 'Member dashboard: explore records, balances, and analytics.'}
        </p>
      </section>

      <section className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2">
          <span>How This Works</span>
          <span
            className="inline-flex items-center justify-center w-5 h-5 rounded-full border border-slate-300 text-[11px] text-slate-600"
            aria-hidden="true"
            title="Quick overview of how records, charts, and scenarios fit together."
          >
            i
          </span>
        </h2>
        {isAdmin && (
          <p className="text-sm text-slate-600 leading-relaxed">
            You can create records from the Records page, then totals and trends will appear here. Go to{' '}
            <Link to="/records" className="text-cyan-700 font-semibold hover:underline">Records</Link>{' '}
            to add income and expense entries.
          </p>
        )}
        {isUser && (
          <p className="text-sm text-slate-600 leading-relaxed">
          As a member, you can view records and analytics but cannot create records or manage users. Ask an admin to add or adjust records when needed.
          </p>
        )}
      </section>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500 font-semibold mb-2">Total Income</p>
          <p className="text-4xl font-bold text-slate-900">${currency(effectiveSummary?.totalIncome)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500 font-semibold mb-2">Total Expenses</p>
          <p className="text-4xl font-bold text-slate-900">${currency(effectiveSummary?.totalExpenses)}</p>
        </div>
        <div className="bg-gradient-to-br from-cyan-700 to-teal-700 rounded-2xl p-6 shadow-lg shadow-cyan-700/25 text-white">
          <p className="text-xs uppercase tracking-[0.18em] text-cyan-100 font-semibold mb-2">Net Balance</p>
          <p className="text-4xl font-bold">${currency(effectiveSummary?.netBalance)}</p>
        </div>
      </section>

      {isAdmin && (
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-2">Admin Snapshot</h3>
          <p className="text-sm text-slate-600">Total registered users: <span className="font-semibold text-slate-900">{userCount}</span></p>
        </section>
      )}

      {canViewAnalytics && (
        <section className="grid grid-cols-1 xl:grid-cols-[2fr_1.4fr] gap-4" aria-label="Analytics charts">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm" aria-label="Monthly income and expense trends">
            <h3 className="text-lg font-bold text-slate-900 mb-1 flex items-center gap-2">
              <span>Monthly Trends</span>
              <span
                className="inline-flex items-center justify-center w-5 h-5 rounded-full border border-slate-300 text-[11px] text-slate-600"
                aria-hidden="true"
                title="Shows how income and expenses move over time. Add dated records to see this chart populate."
              >
                ?
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 mb-3">
              Each point comes from your underlying records. Use the filters on the Records page to control which transactions feed into your analysis.
            </p>
            {monthlyChartData.length === 0 && !isLoading ? (
              <p className="text-sm text-slate-600">No trend data available yet. Trends appear after records are created.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyChartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="incomeArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#22c55e" stopOpacity={0.6} />
                        <stop offset="100%" stopColor="#22c55e" stopOpacity={0.05} />
                      </linearGradient>
                      <linearGradient id="expenseArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f97316" stopOpacity={0.6} />
                        <stop offset="100%" stopColor="#f97316" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(value) => `$${currency(value)}`} />
                    <Legend />
                    <Area type="monotone" dataKey="income" name="Income" stroke="#16a34a" fill="url(#incomeArea)" strokeWidth={2} />
                    <Area type="monotone" dataKey="expense" name="Expense" stroke="#f97316" fill="url(#expenseArea)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm" aria-label="Category breakdown chart">
            <h3 className="text-lg font-bold text-slate-900 mb-1 flex items-center gap-2">
              <span>Category Breakdown</span>
              <span
                className="inline-flex items-center justify-center w-5 h-5 rounded-full border border-slate-300 text-[11px] text-slate-600"
                aria-hidden="true"
                title="Groups income and expenses by category so you can spot where money comes from and where it goes."
              >
                ?
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 mb-3">
              Add records with clear categories (for example, Salary, Rent, Utilities) to see this distribution.
            </p>
            {categoryBreakdown.length === 0 ? (
              <p className="text-sm text-slate-600">No category data yet. Add records to see distribution.</p>
            ) : (
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="h-56 w-full md:w-1/2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip formatter={(value) => `$${currency(value)}`} />
                      <Pie
                        data={categoryBreakdown}
                        dataKey="amount"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        fill="#0f766e"
                        label
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-1">
                  {categoryBreakdown.map((item) => (
                    <div key={item.name} className="flex items-center justify-between text-xs border-b border-slate-100 pb-1">
                      <span className="text-slate-700 truncate mr-2">{item.name}</span>
                      <span className="font-semibold text-slate-900">${currency(item.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>What-if Scenario</span>
              <span
                className="inline-flex items-center justify-center w-5 h-5 rounded-full border border-slate-300 text-[11px] text-slate-600"
                aria-hidden="true"
                title="Simulate changes to income and expenses to see how your net balance might shift."
              >
                ?
              </span>
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Adjust income and expense percentages to see how your net balance would change.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="px-2 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-700">
              Current net: ${currency(effectiveSummary?.netBalance)}
            </span>
            <span className="px-2 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
              Projected net: ${currency(projectedSummary.net)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 mb-2">
              Income adjustment ({whatIfIncomeDelta}%)
            </label>
            <input
              type="range"
              min="-50"
              max="50"
              step="5"
              value={whatIfIncomeDelta}
              onChange={(event) => setWhatIfIncomeDelta(Number(event.target.value))}
              className="w-full accent-emerald-600"
              aria-label="Adjust projected income percentage"
            />
            <p className="text-xs text-slate-600 mt-1">
              Negative values simulate a drop in income; positive values simulate growth.
            </p>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 mb-2">
              Expense adjustment ({whatIfExpenseDelta}%)
            </label>
            <input
              type="range"
              min="-50"
              max="50"
              step="5"
              value={whatIfExpenseDelta}
              onChange={(event) => setWhatIfExpenseDelta(Number(event.target.value))}
              className="w-full accent-rose-600"
              aria-label="Adjust projected expense percentage"
            />
            <p className="text-xs text-slate-600 mt-1">
              Lower expenses (negative values) improve your projected net balance.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900 mb-4">Recent Records</h3>
        {isLoading ? (
          <p className="text-sm text-slate-600">Loading data...</p>
        ) : records.length === 0 ? (
          <p className="text-sm text-slate-600">No records available.</p>
        ) : (
          <div className="space-y-3">
            {records.map((record) => (
              <div key={record._id} className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{record.category}</p>
                  <p className="text-xs text-slate-500">{new Date(record.date).toLocaleDateString()} | {record.type}</p>
                </div>
                <p className={`text-sm font-bold ${record.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {record.type === 'income' ? '+' : '-'}${currency(record.amount)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={() => setIsCoachOpen(true)}
        className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2 rounded-full bg-slate-900 text-white text-xs font-semibold tracking-[0.14em] uppercase px-4 py-3 shadow-xl shadow-slate-900/40 hover:bg-slate-800"
      >
        <span className="material-symbols-outlined text-base">psychology</span>
        <span className="hidden sm:inline">Ask Spending Coach</span>
        <span className="sm:hidden">Coach</span>
      </button>

      {isCoachOpen && (
        <div className="fixed bottom-24 right-6 z-40 w-full max-w-sm">
          <SpendingCoach onClose={() => setIsCoachOpen(false)} />
        </div>
      )}
    </div>
  );
};

export default Dashboard;
