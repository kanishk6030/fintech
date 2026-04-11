import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import apiClient, { getApiErrorMessage } from '../api/client';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!token) {
      setError('Reset link is invalid.');
      return;
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);

    try {
      await apiClient.post('/auth/reset-password', { token, password });
      setMessage('Password reset successfully. Redirecting to login...');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (submitError) {
      setError(getApiErrorMessage(submitError, 'Unable to reset password.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasToken = Boolean(token);

  return (
    <main className="min-h-screen grid lg:grid-cols-[1.1fr_1fr] bg-slate-950">
      <section className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-emerald-500/25 blur-3xl" />
        <div className="absolute -bottom-16 -left-12 w-72 h-72 rounded-full bg-teal-500/20 blur-3xl" />

        <div className="relative z-10">
          <p className="text-sm uppercase tracking-[0.24em] text-emerald-200">Secure reset</p>
          <h1 className="text-5xl font-bold max-w-xl mt-6 leading-tight">Set a fresh password for your account.</h1>
          <p className="text-slate-300 max-w-md mt-5 leading-relaxed">
            Password updates revoke existing sessions so only you keep access.
          </p>
        </div>

        <div className="relative z-10 rounded-2xl border border-white/15 bg-white/5 p-6 max-w-md text-sm text-slate-200 space-y-1">
          <p className="text-xs uppercase tracking-[0.16em] text-emerald-200">Good practice</p>
          <p>Use a unique password you don&apos;t reuse on other sites.</p>
          <p>Avoid sharing or storing it in plaintext channels.</p>
        </div>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-10 bg-slate-50">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-900/10 p-8 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 mb-3">Reset password</p>
          <h2 className="text-3xl font-bold text-slate-900">Choose a new password</h2>
          <p className="text-sm text-slate-600 mt-2 mb-7">
            Enter your new password below. Once updated, any existing sessions will be signed out.
          </p>

          {!hasToken && (
            <p className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">
              This reset link is missing or invalid. Request a new one from the forgot password page.
            </p>
          )}

          {error && (
            <p className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">{error}</p>
          )}

          {message && (
            <p className="mb-4 p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm border border-emerald-200">{message}</p>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2" htmlFor="password">
                New password
              </label>
              <input
                className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-cyan-100 focus:border-cyan-600"
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 6 characters"
                required
                minLength={6}
                disabled={!hasToken}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2" htmlFor="confirmPassword">
                Confirm password
              </label>
              <input
                className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-cyan-100 focus:border-cyan-600"
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Repeat your new password"
                required
                minLength={6}
                disabled={!hasToken}
              />
            </div>

            <button
              className="w-full py-3 px-4 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 transition-colors disabled:opacity-70"
              type="submit"
              disabled={isSubmitting || !hasToken}
            >
              {isSubmitting ? 'Updating password...' : 'Update password'}
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600">
            Back to{' '}
            <Link to="/login" className="font-semibold text-cyan-700 hover:text-cyan-800">
              login
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
};

export default ResetPassword;
