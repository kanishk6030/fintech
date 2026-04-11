import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient, { getApiErrorMessage } from '../api/client';

const Login = ({ onAuthSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const response = await apiClient.post('/auth/login', { email, password });
      const token = response?.data?.data?.token;
      const user = response?.data?.data?.user;

      if (!token || !user) {
        setError('Login response is invalid. Please try again.');
        return;
      }

      onAuthSuccess({ token, user });
      navigate('/');
    } catch (loginError) {
      setError(getApiErrorMessage(loginError, 'Authentication failed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen grid lg:grid-cols-[1.1fr_1fr] bg-slate-950">
      <section className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-white relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-teal-500/30 blur-3xl" />
        <div className="absolute -bottom-16 -left-12 w-72 h-72 rounded-full bg-blue-500/20 blur-3xl" />

        <div className="relative z-10">
          <p className="text-sm uppercase tracking-[0.24em] text-teal-200">Finance Hub</p>
          <h1 className="text-5xl font-bold max-w-xl mt-6 leading-tight">Run finance operations with confidence.</h1>
          <p className="text-slate-300 max-w-md mt-5 leading-relaxed">
            Monitor records, understand trends, and manage users through a role-aware command center.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-3 max-w-md text-center">
          <div className="rounded-2xl border border-white/15 bg-white/5 p-3">
            <p className="text-2xl font-bold">JWT</p>
            <p className="text-xs text-slate-300">Secure Auth</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/5 p-3">
            <p className="text-2xl font-bold">RBAC</p>
            <p className="text-xs text-slate-300">Role Logic</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/5 p-3">
            <p className="text-2xl font-bold">API</p>
            <p className="text-xs text-slate-300">Live Data</p>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-10 bg-slate-50">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-900/10 p-8 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 mb-3">Welcome back</p>
          <h2 className="text-3xl font-bold text-slate-900">Sign in</h2>
          <p className="text-sm text-slate-600 mt-2 mb-7">Use your account to continue to the dashboard.</p>

          {error && (
            <p className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">{error}</p>
          )}

          <form className="space-y-4" onSubmit={handleLogin}>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2" htmlFor="email">Email</label>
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

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2" htmlFor="password">Password</label>
              <input
                className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-cyan-100 focus:border-cyan-600"
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>

            <button
              className="w-full py-3 px-4 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 transition-colors disabled:opacity-70"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600">
            Need an account?{' '}
            <Link to="/signup" className="font-semibold text-cyan-700 hover:text-cyan-800">Create one</Link>
            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-cyan-700 hover:text-cyan-800"
              >
                Forgot password?
              </Link>
            </div>
          </p>
        </div>
      </section>
    </main>
  );
};

export default Login;
