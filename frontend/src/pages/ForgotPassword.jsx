import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../services/authService';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authService.forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh' }} className="flex items-center justify-center px-8">
      <div className="w-full max-w-md animate-fade-in">
        <div className="glass-card">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center mb-6"
            style={{ background: 'linear-gradient(135deg, #6366f1, #818cf8)' }}
          >
            <span className="material-symbols-outlined text-white text-2xl">lock_reset</span>
          </div>

          <h1 className="font-display text-3xl font-bold text-text-main mb-2 leading-tight">Reset your password</h1>

          {sent ? (
            <>
              <p className="text-text-muted text-sm mb-8 leading-relaxed">
                If that email exists, a reset link has been sent. Check your inbox — the link expires in 1 hour.
              </p>
              <Link to="/login" className="btn-primary h-12 flex items-center justify-center gap-2 w-full">
                Back to sign in
              </Link>
            </>
          ) : (
            <>
              <p className="text-text-muted text-sm mb-8 leading-relaxed">
                Enter your account email and we'll send you a link to set a new password.
              </p>
              <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                <div>
                  <label className="panel-label">Email Address</label>
                  <input
                    type="email"
                    className="input-underline"
                    placeholder="name@university.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-red-400 text-xs bg-red-400/10 px-3 py-2.5 rounded-xl">
                    <span className="material-symbols-outlined text-sm">error</span>
                    {error}
                  </div>
                )}

                <button type="submit" className="btn-primary h-12 flex items-center justify-center gap-2 w-full" disabled={loading}>
                  {loading ? (
                    <>
                      <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                      Sending…
                    </>
                  ) : (
                    'Send reset link'
                  )}
                </button>
              </form>
            </>
          )}
        </div>

        <p className="text-center text-text-muted text-sm mt-5">
          Remembered it?{' '}
          <Link to="/login" className="text-primary hover:underline transition-colors">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
