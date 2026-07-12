import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authService } from '../services/authService';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (password !== confirm) return setError('Passwords do not match');
    if (password.length < 8) return setError('Password must be at least 8 characters');
    setLoading(true);
    try {
      await authService.resetPassword(token, password);
      setDone(true);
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
            <span className="material-symbols-outlined text-white text-2xl">key</span>
          </div>

          <h1 className="font-display text-3xl font-bold text-text-main mb-2 leading-tight">Choose a new password</h1>

          {done ? (
            <>
              <p className="text-text-muted text-sm mb-8 leading-relaxed">
                Password updated. You can now sign in with your new password.
              </p>
              <Link to="/login" className="btn-primary h-12 flex items-center justify-center gap-2 w-full">
                Sign in
              </Link>
            </>
          ) : !token ? (
            <>
              <p className="text-text-muted text-sm mb-8 leading-relaxed">
                This reset link is missing its token. Request a new one below.
              </p>
              <Link to="/forgot-password" className="btn-primary h-12 flex items-center justify-center gap-2 w-full">
                Request new link
              </Link>
            </>
          ) : (
            <>
              <p className="text-text-muted text-sm mb-8 leading-relaxed">
                Minimum 8 characters.
              </p>
              <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                <div>
                  <label className="panel-label">New Password</label>
                  <input
                    type="password"
                    className="input-underline"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="panel-label">Confirm Password</label>
                  <input
                    type="password"
                    className="input-underline"
                    placeholder="••••••••"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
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
                      Updating…
                    </>
                  ) : (
                    'Update password'
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
