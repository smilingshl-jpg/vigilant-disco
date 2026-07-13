import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Login() {
  const { login } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await authService.login(form.email, form.password);
      login(data);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* TopBar */}
      <header
        className="fixed top-0 w-full z-50 flex items-center justify-between px-8 h-16"
        style={{ background: 'var(--topbar-bg)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--card-border)' }}
      >
        <span className="font-display font-bold text-xl text-text-main tracking-tight">Don's Den</span>
        <div className="flex items-center gap-3 text-sm">
          <button
            onClick={toggle}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-text-muted hover:text-text-main transition-all"
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            <span className="material-symbols-outlined text-base">
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
          <span className="text-text-muted">Don't have an account?</span>
          <Link to="/register" className="text-primary font-semibold hover:underline transition-colors">
            Create an account
          </Link>
        </div>
      </header>

      {/* Main — 2 columns */}
      <main className="flex-1 flex pt-16">

        {/* Left: login card */}
        <div className="w-full lg:w-1/2 flex items-center justify-center px-8 lg:px-16 py-12">
          <div className="w-full max-w-md animate-fade-in">

            {/* Card */}
            <div className="glass-card">
              {/* Icon */}
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center mb-6"
                style={{ background: 'linear-gradient(135deg, #6366f1, #818cf8)' }}
              >
                <span className="material-symbols-outlined text-white text-2xl">auto_stories</span>
              </div>

              <h1 className="font-display text-4xl font-bold text-text-main mb-2 leading-tight">
                Welcome back
              </h1>
              <p className="text-text-muted text-sm mb-8 leading-relaxed">
                Access your personalized study atelier and curated research resources.
              </p>

              <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                <div>
                  <label className="panel-label">Email Address</label>
                  <input
                    type="email"
                    className="input-underline"
                    placeholder="name@university.edu"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-0">
                    <label className="panel-label" style={{ marginTop: 0 }}>Password</label>
                    <Link className="text-xs text-primary hover:underline" to="/forgot-password">Forgot password?</Link>
                  </div>
                  <input
                    type="password"
                    className="input-underline"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                  />
                </div>

                <label className="flex items-center gap-2.5 text-sm text-text-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-white/20 bg-transparent accent-primary"
                  />
                  Remember this device
                </label>

                {error && (
                  <div className="flex items-center gap-2 text-red-400 text-xs bg-red-400/10 px-3 py-2.5 rounded-xl">
                    <span className="material-symbols-outlined text-sm">error</span>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-primary h-12 flex items-center justify-center gap-2 w-full"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                      Signing in…
                    </>
                  ) : (
                    <>
                      Sign In to Don's Den
                      <span className="material-symbols-outlined text-base">arrow_forward</span>
                    </>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="relative my-7">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t" style={{ borderColor: 'var(--card-border)' }} />
                </div>
                <div className="relative flex justify-center">
                  <span
                    className="px-4 text-[10px] text-text-muted/60 uppercase tracking-widest"
                    style={{ background: 'var(--surface-hi)' }}
                  >
                    Institutional Access
                  </span>
                </div>
              </div>

              {/* Google button */}
              <button
                type="button"
                className="w-full h-12 rounded-xl flex items-center justify-center gap-3 text-sm text-text-muted hover:text-text-main transition-all"
                style={{ border: '1px solid var(--card-border)' }}
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
                  <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
                  <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
                  <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
                </svg>
                Continue with University Google Account
              </button>
            </div>

            <p className="text-center text-text-muted text-sm mt-5">
              No account?{' '}
              <Link to="/register" className="text-primary hover:underline transition-colors">
                Create one
              </Link>
            </p>
            <p className="text-center text-text-muted/40 text-xs font-body mt-3">
              <Link to="/terms" className="hover:text-text-muted hover:underline">Terms</Link>
              {' · '}
              <Link to="/privacy" className="hover:text-text-muted hover:underline">Privacy</Link>
            </p>
          </div>
        </div>

        {/* Right: illustration panel — desktop only */}
        <div className="hidden lg:block w-1/2 relative overflow-hidden">
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, var(--surface) 0%, var(--surface-hi) 60%, var(--surface) 100%)' }}
          >
            <span
              className="material-symbols-outlined select-none pointer-events-none"
              style={{
                fontSize: '220px',
                color: 'rgba(99,102,241,0.12)',
                fontVariationSettings: "'FILL' 1, 'wght' 200",
              }}
            >
              auto_stories
            </span>
            <div
              className="absolute"
              style={{
                width: 300, height: 300, borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)',
                top: '20%', left: '30%',
              }}
            />
            <div
              className="absolute"
              style={{
                width: 200, height: 200, borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)',
                bottom: '25%', right: '20%',
              }}
            />
            <div
              className="absolute inset-y-0 left-0 w-32 pointer-events-none"
              style={{ background: 'linear-gradient(to right, var(--bg), transparent)' }}
            />
          </div>
        </div>
      </main>

      <footer className="px-8 py-4 flex flex-col md:flex-row justify-between items-center gap-3 text-[11px] text-text-muted/40 uppercase tracking-widest relative z-10">
        <div className="flex gap-6">
          <a href="#" className="hover:text-text-muted transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-text-muted transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-text-muted transition-colors">Help Center</a>
        </div>
        <div>© 2025 Don's Den. AI-Augmented Research Environment.</div>
      </footer>
    </div>
  );
}
