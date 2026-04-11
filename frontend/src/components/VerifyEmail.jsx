import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import apiClient, { getApiErrorMessage } from '../api/client';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [status, setStatus] = useState('pending'); // pending | success | error
  const [message, setMessage] = useState('');

  useEffect(() => {
    const runVerification = async () => {
      if (!token) {
        setStatus('error');
        setMessage('Verification token is missing or invalid.');
        return;
      }

      try {
        const response = await apiClient.get('/auth/verify-email', {
          params: { token },
        });
        setStatus('success');
        setMessage(response?.data?.message || 'Email verified successfully.');
      } catch (error) {
        setStatus('error');
        setMessage(getApiErrorMessage(error, 'Unable to verify email.'));
      }
    };

    runVerification();
  }, [token]);

  const isPending = status === 'pending';
  const isSuccess = status === 'success';
  const isError = status === 'error';

  return (
    <main className="min-h-screen grid lg:grid-cols-[1.1fr_1fr] bg-slate-950">
      <section className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950 text-white relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-cyan-500/25 blur-3xl" />
        <div className="absolute -bottom-16 -left-12 w-72 h-72 rounded-full bg-emerald-500/20 blur-3xl" />

        <div className="relative z-10">
          <p className="text-sm uppercase tracking-[0.24em] text-cyan-200">Email verification</p>
          <h1 className="text-5xl font-bold max-w-xl mt-6 leading-tight">Bind your account to a trusted inbox.</h1>
          <p className="text-slate-300 max-w-md mt-5 leading-relaxed">
            Verified emails let the system contact the right person for alerts, resets, and approvals.
          </p>
        </div>

        <div className="relative z-10 rounded-2xl border border-white/15 bg-white/5 p-6 max-w-md text-sm text-slate-200 space-y-1">
          <p className="text-xs uppercase tracking-[0.16em] text-cyan-200">Why verify?</p>
          <p>Protects against typo signups and ensures notifications reach you.</p>
          <p>Required when `REQUIRE_EMAIL_VERIFICATION` is enabled on the backend.</p>
        </div>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-10 bg-slate-50">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-900/10 p-8 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 mb-3">Verify email</p>
          <h2 className="text-3xl font-bold text-slate-900">Finalizing your account</h2>
          <p className="text-sm text-slate-600 mt-2 mb-7">
            We&apos;re confirming that this email address belongs to you.
          </p>

          {isPending && (
            <p className="mb-4 p-3 rounded-xl bg-slate-50 text-slate-700 text-sm border border-slate-200">
              Verifying your email, please wait...
            </p>
          )}

          {isSuccess && (
            <p className="mb-4 p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm border border-emerald-200">{message}</p>
          )}

          {isError && (
            <p className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">{message}</p>
          )}

          <p className="mt-4 text-sm text-slate-600">
            You can now{' '}
            <Link to="/login" className="font-semibold text-cyan-700 hover:text-cyan-800">
              return to login
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
};

export default VerifyEmail;
