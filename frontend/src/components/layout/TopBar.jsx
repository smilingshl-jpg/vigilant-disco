import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import ModelSelector from '../ui/ModelSelector';

const NAV_LINKS = [
  { to: '/',       label: 'Dashboard'     },
  { to: '/study',  label: 'Study Session' },
  { to: '/upload', label: 'My Files'      },
];

export default function TopBar({ showSearch = false, onNavigate }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const initials = user?.name?.[0]?.toUpperCase() ?? 'U';

  return (
    <header
      className="h-16 shrink-0 flex items-center px-6 gap-4 z-50 sticky top-0"
      style={{
        background: 'var(--topbar-bg)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--card-border)',
      }}
    >
      {/* Logo / wordmark */}
      <NavLink to="/" className="flex items-center shrink-0 mr-4">
        <span className="font-display font-bold text-lg text-text-main tracking-tight">
          Don's Den
        </span>
      </NavLink>

      {/* Center nav links — hidden on mobile */}
      {!showSearch && (
        <nav className="hidden md:flex items-center gap-1 flex-1 justify-center">
          {NAV_LINKS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={onNavigate ? (e) => { e.preventDefault(); onNavigate(to); } : undefined}
              className={({ isActive }) =>
                `px-4 py-1.5 text-sm font-body transition-colors duration-150 ${
                  isActive ? 'text-text-main font-medium' : 'text-text-muted hover:text-text-main'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      )}

      {/* Search bar — session mode */}
      {showSearch && (
        <div className="flex-1 flex justify-center">
          <div
            className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl w-64"
            style={{ background: 'var(--surface-hi)', border: '1px solid var(--card-border)' }}
          >
            <span className="material-symbols-outlined text-text-muted/50 text-base">search</span>
            <input
              type="text"
              placeholder="Search knowledge…"
              className="bg-transparent text-sm text-text-main placeholder-text-muted/40 outline-none w-full font-body"
            />
          </div>
        </div>
      )}

      {/* Right icons */}
      {user && (
        <div className="flex items-center gap-2 ml-auto">
          {/* Theme toggle */}
          <button
            onClick={toggle}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-text-muted hover:text-text-main transition-all"
            style={{ background: 'transparent' }}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <span className="material-symbols-outlined text-base">
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>

          {/* Bell */}
          <button className="text-text-muted/60 hover:text-text-main transition-colors">
            <span className="material-symbols-outlined text-xl">notifications</span>
          </button>

          {/* Avatar */}
          <button
            onClick={() => navigate('/profile')}
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white transition-opacity hover:opacity-80"
            style={{ background: 'linear-gradient(135deg, #6366f1, #818cf8)' }}
          >
            {initials}
          </button>

          {/* Model selector */}
          <ModelSelector />

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="text-text-muted/40 hover:text-red-400 transition-colors ml-1"
            title="Logout"
          >
            <span className="material-symbols-outlined text-xl">logout</span>
          </button>
        </div>
      )}
    </header>
  );
}
