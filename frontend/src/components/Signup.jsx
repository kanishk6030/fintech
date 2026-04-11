import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient, { getApiErrorMessage } from '../api/client';

const roles = [
  { value: 'user', label: 'Member - analytics access' },
  { value: 'admin', label: 'Admin - full access' },
];

const Signup = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccessMessage('');
    setIsSubmitting(true);

    try {
      const response = await apiClient.post('/auth/register', formData);
      const verificationEmailSent = response?.data?.data?.verificationEmailSent;

      if (verificationEmailSent) {
        setSuccessMessage('Account created. Check your email for a verification link, then log in.');
      } else {
        setSuccessMessage('Account created successfully. You can now log in.');
      }
    } catch (submitError) {
      if (submitError?.response?.status === 409) {
        setError('This email is already registered. Use a different email or log in.');
      } else {
        setError(getApiErrorMessage(submitError, 'Registration failed. Please check your details.'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen grid lg:grid-cols-[1fr_1.1fr] bg-slate-950">
      <section className="flex items-center justify-center p-6 sm:p-10 bg-slate-50 order-2 lg:order-1">
        <div className="w-full max-w-xl bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-900/10 p-8 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 mb-3">Join the workspace</p>
          <h2 className="text-3xl font-bold text-slate-900">Create account</h2>
          <p className="text-sm text-slate-600 mt-2 mb-7">Register a new user and choose role access.</p>

          {error && (
            <p className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">{error}</p>
          )}

          {successMessage && (
            <p className="mb-4 p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm border border-emerald-200">{successMessage}</p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2">Full name</label>
              <input
                id="name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-cyan-100 focus:border-cyan-600"
                required
                minLength={2}
                placeholder="Your full name"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2">Email</label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-cyan-100 focus:border-cyan-600"
                required
                placeholder="you@company.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-cyan-100 focus:border-cyan-600"
                required
                minLength={6}
                placeholder="At least 6 characters"
              />
            </div>

            <div>
              <label htmlFor="role" className="block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 mb-2">Role</label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 bg-white focus:outline-none focus:ring-4 focus:ring-cyan-100 focus:border-cyan-600"
              >
                {roles.map((role) => (
                  <option key={role.value} value={role.value}>{role.label}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 transition-colors disabled:opacity-70"
            >
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="text-cyan-700 font-semibold hover:text-cyan-800">Log in</Link>
          </p>
        </div>
      </section>

      <section className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950 text-white relative overflow-hidden order-1 lg:order-2">
        <div className="absolute -top-20 -left-20 w-72 h-72 rounded-full bg-cyan-400/25 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 w-72 h-72 rounded-full bg-blue-500/20 blur-3xl" />

        <div className="relative z-10">
          <p className="text-sm uppercase tracking-[0.24em] text-cyan-200">Secure onboarding</p>
          <h1 className="text-5xl font-bold max-w-xl mt-6 leading-tight">Set up role-driven access in minutes.</h1>
          <p className="text-slate-300 max-w-md mt-5 leading-relaxed">
            Choose the correct permission level while creating users so your team sees exactly what they need.
          </p>
        </div>

        <div className="relative z-10 rounded-2xl border border-white/15 bg-white/5 p-6 max-w-md">
          <p className="text-xs uppercase tracking-[0.16em] text-cyan-200">Roles</p>
          <ul className="mt-3 text-sm text-slate-200 space-y-1">
          <li>Member (user): records + analytics visibility</li>
          <li>Admin: records creation + user management</li>
          </ul>
        </div>
      </section>
    </main>
  );
};

export default Signup;
