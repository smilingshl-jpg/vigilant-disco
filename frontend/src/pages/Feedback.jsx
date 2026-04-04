import React, { useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import LeftSidebar from '../components/layout/LeftSidebar';
import { ticketService } from '../services/ticketService';
import { useAuth } from '../context/AuthContext';

const TYPES = [
  { key: 'feedback',  label: 'General Feedback', icon: 'rate_review',       color: '#6366f1' },
  { key: 'complaint', label: 'Complaint',         icon: 'report',            color: '#f87171' },
  { key: 'bug',       label: 'Bug Report',        icon: 'bug_report',        color: '#fbbf24' },
  { key: 'feature',   label: 'Feature Request',   icon: 'lightbulb',         color: '#34d399' },
];

export default function Feedback() {
  const { user } = useAuth();
  const [type, setType]       = useState('feedback');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError]     = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setLoading(true);
    setError('');
    try {
      await ticketService.submit({ type, subject, message });
      setSuccess(true);
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const selectedType = TYPES.find((t) => t.key === type);

  return (
    <DashboardLayout
      left={<LeftSidebar mode="dashboard" />}
      center={
        <div className="max-w-xl mx-auto px-6 py-8 animate-fade-in">

          {/* Header */}
          <div className="mb-7">
            <p className="sidebar-label mb-0.5">Support</p>
            <h1 className="font-display text-3xl text-text-main italic">Feedback & Support</h1>
            <p className="text-text-muted text-sm mt-1 font-body">
              Report issues, request features, or send feedback. Every ticket is saved and reviewed.
            </p>
          </div>

          {success ? (
            <div
              className="rounded-2xl p-8 text-center animate-fade-in"
              style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}
            >
              <span
                className="material-symbols-outlined block mb-3 text-primary"
                style={{ fontSize: 48, fontVariationSettings: "'FILL' 1" }}
              >
                check_circle
              </span>
              <h2 className="font-display text-xl text-text-main italic mb-2">Ticket Submitted</h2>
              <p className="text-text-muted text-sm mb-6">
                Your {selectedType?.label.toLowerCase()} has been recorded. Thank you for helping improve the platform.
              </p>
              <button
                className="btn-outline text-sm"
                onClick={() => setSuccess(false)}
              >
                Submit another
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl p-6 space-y-6"
              style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}
            >
              {/* Submitted by */}
              {user && (
                <div
                  className="flex items-center gap-3 px-4 py-3 rounded-xl"
                  style={{ background: 'var(--surface-hi)', border: '1px solid var(--card-border)' }}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                    style={{ background: 'linear-gradient(135deg, #6366f1, #818cf8)' }}
                  >
                    {user.name?.[0]?.toUpperCase() ?? 'U'}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-text-main">{user.name}</div>
                    <div className="text-xs text-text-muted/60">{user.email}</div>
                  </div>
                  <span
                    className="ml-auto text-[10px] px-2 py-0.5 rounded-full font-medium"
                    style={{ background: 'rgba(99,102,241,0.12)', color: 'var(--primary)' }}
                  >
                    Logged in
                  </span>
                </div>
              )}

              {/* Type selector */}
              <div>
                <p className="text-[10px] text-text-muted/60 uppercase tracking-widest mb-2">Ticket Type</p>
                <div className="grid grid-cols-2 gap-2">
                  {TYPES.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setType(t.key)}
                      className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-left transition-all"
                      style={{
                        background: type === t.key ? `${t.color}18` : 'var(--surface-hi)',
                        border: `1px solid ${type === t.key ? t.color + '55' : 'var(--card-border)'}`,
                      }}
                    >
                      <span
                        className="material-symbols-outlined text-base flex-shrink-0"
                        style={{ color: type === t.key ? t.color : 'var(--text-muted)', fontVariationSettings: "'FILL' 1" }}
                      >
                        {t.icon}
                      </span>
                      <span className="text-sm font-medium text-text-main">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject */}
              <div>
                <p className="text-[10px] text-text-muted/60 uppercase tracking-widest mb-2">Subject</p>
                <input
                  type="text"
                  className="input-underline w-full"
                  placeholder="Brief summary of your ticket…"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  maxLength={255}
                  required
                />
              </div>

              {/* Message */}
              <div>
                <p className="text-[10px] text-text-muted/60 uppercase tracking-widest mb-2">Details</p>
                <textarea
                  className="w-full rounded-xl px-4 py-3 text-sm font-body outline-none resize-none transition-colors"
                  style={{
                    background: 'var(--surface-hi)',
                    border: '1px solid var(--card-border)',
                    color: 'var(--text)',
                    minHeight: 140,
                  }}
                  placeholder="Describe your feedback, issue, or request in detail…"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>

              {error && (
                <div
                  className="px-4 py-3 rounded-xl text-sm flex items-center gap-2"
                  style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171' }}
                >
                  <span className="material-symbols-outlined text-base">error</span>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !subject.trim() || !message.trim()}
                className="btn-primary w-full flex items-center justify-center gap-2 py-3"
              >
                {loading ? (
                  <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                ) : (
                  <span className="material-symbols-outlined text-base">send</span>
                )}
                {loading ? 'Submitting…' : 'Submit Ticket'}
              </button>
            </form>
          )}
        </div>
      }
    />
  );
}
