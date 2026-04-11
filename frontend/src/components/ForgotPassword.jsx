import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient, { getApiErrorMessage } from '../api/client';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSubmitting(true);

    try {
      const trimmedEmail = email.trim();
      if (!trimmedEmail) {
        setError('Email is required');
        return;
      }

      await apiClient.post('/auth/forgot-password', { email: trimmedEmail });
      setMessage('If an account exists for this email, a reset link has been sent.');
    } catch (submitError) {
      setError(getApiErrorMessage(submitError, 'Unable to send reset link.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen grid lg:grid-cols-[1.1fr_1fr] bg-slate-950">
      <section className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="absolute -bottom-16 -left-12 w-72 h-72 rounded-full bg-sky-500/20 blur-3xl" />

        <div className="relative z-10">
          <p className="text-sm uppercase tracking-[0.24em] text-indigo-200">Account recovery</p>
          <h1 className="text-5xl font-bold max-w-xl mt-6 leading-tight">Regain secure access to your workspace.</h1>
          <p className="text-slate-300 max-w-md mt-5 leading-relaxed">
            We use one-time links to help you reset your password without exposing sensitive information.
          </p>
        </div>

        <div className="relative z-10 rounded-2xl border border-white/15 bg-white/5 p-6 max-w-md text-sm text-slate-200 space-y-1">
          <p className="text-xs uppercase tracking-[0.16em] text-indigo-200">Safety notes</p>
          <p>Reset links expire automatically after a short time window.</p>
          <p>For your security, responses are generic – we never confirm whether an email exists.</p>
        </div>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-10 bg-slate-50">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-900/10 p-8 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 mb-3">Forgot password</p>
          <h2 className="text-3xl font-bold text-slate-900">Request reset link</h2>
          <p className="text-sm text-slate-600 mt-2 mb-7">
            Enter the email associated with your account and we&apos;ll send a secure reset link if it exists.
          </p>

          {error && (
            <p className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">{error}</p>
          )}

          {message && (
            <p className="mb-4 p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm border border-emerald-200">{message}</p>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2" htmlFor="email">
                Email
              </label>
              <input
                className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-cyan-100 focus:border-cyan-600"
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                required
              />
            </div>

            <button
              className="w-full py-3 px-4 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 transition-colors disabled:opacity-70"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Sending link...' : 'Send reset link'}
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600">
            Remembered it?{' '}
            <Link to="/login" className="font-semibold text-cyan-700 hover:text-cyan-800">
              Back to login
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
};

export default ForgotPassword;
