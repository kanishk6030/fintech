import React, { useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/client';

const SpendingCoach = ({ onClose }) => {
  const [conversation, setConversation] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('overspending');

  const [overspendPeriod, setOverspendPeriod] = useState('3m');
  const [overspendCategory, setOverspendCategory] = useState('');

  const [cutCategoryName, setCutCategoryName] = useState('');
  const [cutPercent, setCutPercent] = useState(20);

  const [targetAmount, setTargetAmount] = useState('');
  const [targetMonths, setTargetMonths] = useState('6');

  const buildQuestionFromTemplate = () => {
    if (selectedTemplate === 'overspending') {
      const periodLabel =
        overspendPeriod === '1m' ? 'last 1 month' : overspendPeriod === '6m' ? 'last 6 months' : 'last 3 months';
      const focus = overspendCategory.trim()
        ? `Focus especially on this category: ${overspendCategory.trim()}.`
        : 'Look across all categories.';

      return `Question type: overspending overview.
Time period: ${periodLabel}.
${focus}
Please identify where I am overspending and give 3-5 concrete, practical steps to control expenses.`;
    }

    if (selectedTemplate === 'cut-category') {
      const category = cutCategoryName.trim() || 'the biggest discretionary category you can detect';
      const percent = Number.isFinite(Number(cutPercent)) ? cutPercent : 20;

      return `Question type: cut one category.
Category to focus on: ${category}.
Planned reduction: about ${percent}%.
Please estimate how this could impact my spending and suggest clear ways to actually achieve this reduction without being unrealistic.`;
    }

    if (selectedTemplate === 'savings-goal') {
      const amount = Number(targetAmount) || 0;
      const months = Number(targetMonths) || 6;

      return `Question type: savings goal.
Desired additional savings per month: ${amount}.
Time horizon in months: ${months}.
Using my existing income and expense patterns, explain what I should change so I have a realistic chance to hit this goal.`;
    }

    return '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSending) return;

    const builtQuestion = buildQuestionFromTemplate();
    if (!builtQuestion) {
      setError('Please choose a question to ask.');
      return;
    }

    setIsSending(true);
    setError('');

    const userSummary =
      selectedTemplate === 'overspending'
        ? 'Where am I overspending and how can I control it?'
        : selectedTemplate === 'cut-category'
          ? 'What happens if I cut one category by a certain percent?'
          : 'How can I reach my savings goal?';

    const nextConversation = [
      ...conversation,
      { role: 'user', text: userSummary },
    ];
    setConversation(nextConversation);

    try {
      const response = await apiClient.post('/ai/assistant', { question: builtQuestion });
      const answer = response?.data?.data?.answer || 'No answer received from assistant.';

      setConversation([
        ...nextConversation,
        { role: 'assistant', text: answer },
      ]);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to reach the assistant right now.'));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/10 p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <span>Spending Coach (AI)</span>
            <span
              className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-slate-300 text-[10px] text-slate-600"
              aria-hidden="true"
              title="Ask questions about your recent spending and get suggestions to control expenses."
            >
              ?
            </span>
          </h3>
          <p className="text-[11px] text-slate-600 mt-1 max-w-xs">
            Pick a question below and fill in the small details so the coach can answer quickly and clearly.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-700 text-xs"
            aria-label="Close spending coach"
          >
            
            ×
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 mb-4">
        <div>
          <p className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 mb-2">
            Choose a question
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setSelectedTemplate('overspending')}
              className={`text-left text-xs rounded-xl border px-3 py-2 transition-colors ${
                selectedTemplate === 'overspending'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-300 bg-white hover:border-slate-400'
              }`}
            >
              Where am I overspending and how can I control it?
            </button>
            <button
              type="button"
              onClick={() => setSelectedTemplate('cut-category')}
              className={`text-left text-xs rounded-xl border px-3 py-2 transition-colors ${
                selectedTemplate === 'cut-category'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-300 bg-white hover:border-slate-400'
              }`}
            >
              What happens if I cut one spending category by a certain percent?
            </button>
            <button
              type="button"
              onClick={() => setSelectedTemplate('savings-goal')}
              className={`text-left text-xs rounded-xl border px-3 py-2 transition-colors ${
                selectedTemplate === 'savings-goal'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-300 bg-white hover:border-slate-400'
              }`}
            >
              How can I reach a specific monthly savings goal?
            </button>
          </div>
        </div>

        {selectedTemplate === 'overspending' && (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-[11px] font-semibold text-slate-700">Follow-up details</p>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-slate-600" htmlFor="overspend-period">
                Time period
              </label>
              <select
                id="overspend-period"
                value={overspendPeriod}
                onChange={(event) => setOverspendPeriod(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
              >
                <option value="1m">Last 1 month</option>
                <option value="3m">Last 3 months</option>
                <option value="6m">Last 6 months</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-slate-600" htmlFor="overspend-category">
                Focus on category (optional)
              </label>
              <input
                id="overspend-category"
                type="text"
                value={overspendCategory}
                onChange={(event) => setOverspendCategory(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-800"
                placeholder="e.g. Food, Shopping, Travel"
              />
            </div>
          </div>
        )}

        {selectedTemplate === 'cut-category' && (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-[11px] font-semibold text-slate-700">Follow-up details</p>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-slate-600" htmlFor="cut-category-name">
                Category to cut
              </label>
              <input
                id="cut-category-name"
                type="text"
                value={cutCategoryName}
                onChange={(event) => setCutCategoryName(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-800"
                placeholder="e.g. Eating out, Subscriptions"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-slate-600" htmlFor="cut-percent">
                Planned reduction (%)
              </label>
              <input
                id="cut-percent"
                type="number"
                min="5"
                max="80"
                step="5"
                value={cutPercent}
                onChange={(event) => setCutPercent(Number(event.target.value))}
                className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-800"
              />
            </div>
          </div>
        )}

        {selectedTemplate === 'savings-goal' && (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-[11px] font-semibold text-slate-700">Follow-up details</p>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-slate-600" htmlFor="target-amount">
                Extra savings per month you want (number)
              </label>
              <input
                id="target-amount"
                type="number"
                min="0"
                value={targetAmount}
                onChange={(event) => setTargetAmount(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-800"
                placeholder="e.g. 5000"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-slate-600" htmlFor="target-months">
                How many months to stick with this goal?
              </label>
              <input
                id="target-months"
                type="number"
                min="1"
                max="36"
                value={targetMonths}
                onChange={(event) => setTargetMonths(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-800"
                placeholder="e.g. 6"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500">
            The assistant uses these details plus your records to answer.
          </p>
          <button
            type="submit"
            disabled={isSending}
            className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-[0.14em] uppercase transition-colors ${
              isSending
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {isSending ? 'Asking...' : 'Ask Coach'}
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {error}
        </div>
      )}

      {conversation.length > 0 && (
        <div className="max-h-52 overflow-y-auto space-y-3 border-t border-slate-100 pt-3 mt-2">
          {conversation.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={
                message.role === 'user'
                  ? 'flex justify-end'
                  : 'flex justify-start'
              }
            >
              <div
                className={
                  message.role === 'user'
                    ? 'max-w-[85%] rounded-2xl bg-slate-900 text-white text-xs px-3 py-2 shadow-sm'
                    : 'max-w-[85%] rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-800 px-3 py-2'
                }
              >
                {message.text}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default SpendingCoach;
