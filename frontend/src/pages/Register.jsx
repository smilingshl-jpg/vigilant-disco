import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Register() {
  const { login } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      const data = await authService.register(form.name, form.email, form.password);
      if (data.pending) {
        setPending(true);
      } else {
        login(data);
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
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
          <span className="text-text-muted">Already have an account?</span>
          <Link to="/login" className="text-primary font-semibold hover:underline transition-colors">
            Sign in
          </Link>
        </div>
      </header>

      {/* Main — 2 columns */}
      <main className="flex-1 flex pt-16">

        {/* Left: register card */}
        <div className="w-full lg:w-1/2 flex items-center justify-center px-8 lg:px-16 py-12">
          <div className="w-full max-w-md animate-fade-in">

            <div className="glass-card">
              {pending ? (
                <div className="flex flex-col items-center text-center gap-4 py-4">
                  <div
                    className="w-14 h-14 rounded-xl flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg, #22c55e, #4ade80)' }}
                  >
                    <span className="material-symbols-outlined text-white text-3xl">mark_email_read</span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-text-main">Request sent!</h2>
                  <p className="text-text-muted text-sm leading-relaxed max-w-xs">
                    Your account has been created. You'll be able to log in once your access is approved.
                  </p>
                  <Link to="/login" className="btn-primary mt-2 px-6 py-2.5 text-sm">
                    Back to Login
                  </Link>
                </div>
              ) : (
              <>
              {/* Icon */}
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center mb-6"
                style={{ background: 'linear-gradient(135deg, #6366f1, #818cf8)' }}
              >
                <span className="material-symbols-outlined text-white text-2xl">school</span>
              </div>

              <h1 className="font-display text-4xl font-bold text-text-main mb-2 leading-tight">
                Create your account
              </h1>
              <p className="text-text-muted text-sm mb-8 leading-relaxed">
                Join Don's Den and start your personalized AI-augmented study journey.
              </p>

              <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                {/* Name */}
                <div>
                  <label className="panel-label">Full Name</label>
                  <input
                    type="text"
                    className="input-underline"
                    placeholder="Your name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                {/* Email */}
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

                {/* Password */}
                <div>
                  <label className="panel-label">Password</label>
                  <input
                    type="password"
                    className="input-underline"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                  />
                </div>

                {/* Error */}
                {error && (
                  <div className="flex items-center gap-2 text-red-400 text-xs bg-red-400/8 px-3 py-2.5 rounded-xl">
                    <span className="material-symbols-outlined text-sm">error</span>
                    {error}
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  className="btn-primary h-12 flex items-center justify-center gap-2 w-full"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                      Creating account…
                    </>
                  ) : (
                    <>
                      Create Account
                      <span className="material-symbols-outlined text-base">arrow_forward</span>
                    </>
                  )}
                </button>

                <p className="text-center text-text-muted/50 text-xs font-body mt-3">
                  By creating an account you agree to the{' '}
                  <Link to="/terms" className="text-primary/80 hover:underline">Terms of Service</Link> and{' '}
                  <Link to="/privacy" className="text-primary/80 hover:underline">Privacy Policy</Link>.
                </p>
              </form>
              </>
              )}
            </div>

            <p className="text-center text-text-muted text-sm mt-5">
              Already have an account?{' '}
              <Link to="/login" className="text-primary hover:underline transition-colors">
                Sign in
              </Link>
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
              school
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
              className="absolute inset-y-0 left-0 w-32 pointer-events-none"
              style={{ background: 'linear-gradient(to right, var(--bg), transparent)' }}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-8 py-4 flex flex-col md:flex-row justify-between items-center gap-3 text-[11px] text-text-muted/40 uppercase tracking-widest relative z-10">
        <div className="flex gap-6">
          <a href="#" className="hover:text-text-muted transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-text-muted transition-colors">Terms of Service</a>
        </div>
        <div>© 2025 Don's Den. AI-Augmented Research Environment.</div>
      </footer>
    </div>
  );
}
