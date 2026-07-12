import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { performanceService } from '../services/performanceService';
import { authService } from '../services/authService';
import { aiService } from '../services/aiService';
import PerformanceChart from '../components/analytics/PerformanceChart';
import SkillRadar from '../components/analytics/SkillRadar';

const TAC_COLORS = { K: '#60a5fa', A: '#34d399', T: '#f472b6', C: '#fbbf24' };

// Common zones first; full IANA list when the browser supports it
const ROLE_LABELS = {
  question: 'Question generation',
  grading: 'Answer grading',
  explanation: 'Explanations',
  chat: 'Tutor chat',
  extraction: 'Concept/question extraction',
  studyPlan: 'Study plans',
};

const TIMEZONES = (() => {
  try { return Intl.supportedValuesOf('timeZone'); }
  catch { return ['America/Toronto', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Europe/London', 'Asia/Kolkata', 'UTC']; }
})();

export default function Profile() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);

  // Preferences form (Issue #12)
  const [form, setForm] = useState(null); // null until profile loads
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState(null);

  // AI model routing (V2 #3)
  const [modelInfo, setModelInfo] = useState(null); // { models, roles }

  useEffect(() => {
    performanceService.getStats().then(setStats).catch(console.error);
    aiService.getModels().then(setModelInfo).catch(() => {});
    authService.getProfile()
      .then((p) => setForm({
        name: p.name || '',
        learning_goal: p.learning_goal || '',
        timezone: p.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || '',
        daily_target: p.daily_target ?? 10,
      }))
      .catch(console.error);
  }, []);

  async function handleRoleModelChange(role, model) {
    const prev = modelInfo;
    setModelInfo((m) => ({ ...m, roles: { ...m.roles, [role]: model } })); // optimistic
    try { await aiService.setRoleModel(role, model); }
    catch { setModelInfo(prev); }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSaving(true);
    setSaveMsg(null);
    try {
      const updated = await authService.updateProfile({
        name: form.name,
        learning_goal: form.learning_goal,
        timezone: form.timezone,
        daily_target: Number(form.daily_target),
      });
      updateUser({ name: updated.name });
      setSaveMsg({ ok: true, text: 'Saved' });
    } catch (err) {
      setSaveMsg({ ok: false, text: err.response?.data?.error || 'Failed to save' });
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMsg(null), 4000);
    }
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <DashboardLayout
      center={
        <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
          {/* User card */}
          <div
            className="rounded-2xl p-6 flex items-center justify-between gap-4"
            style={{
              background: 'linear-gradient(135deg, rgba(99,102,241,0.08) 0%, var(--card-hi-bg) 100%)',
              border: '1px solid rgba(99,102,241,0.15)',
            }}
          >
            <div className="flex items-center gap-4">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-semibold font-body"
                style={{ background: 'linear-gradient(135deg,#6366f1,#818cf8)', color: '#fff' }}
              >
                {user?.name?.[0]?.toUpperCase() ?? 'U'}
              </div>
              <div>
                <p className="font-display text-2xl text-text-main italic">{user?.name}</p>
                <p className="text-text-muted text-sm font-body mt-0.5">{user?.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-text-muted/60 hover:text-red-400 transition-colors text-sm font-body"
            >
              <span className="material-symbols-outlined text-base leading-none">logout</span>
              Sign out
            </button>
          </div>

          {/* Preferences (Issue #12) */}
          {form && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-2xl p-6 space-y-4"
              style={{ background: 'var(--card-hi-bg)', border: '1px solid var(--card-border)' }}
            >
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary/70 text-base" style={{ fontVariationSettings: "'FILL' 1" }}>tune</span>
                <h3 className="sidebar-label">Preferences</h3>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-text-muted text-xs font-body block mb-1.5">Display name</label>
                  <input
                    className="w-full bg-transparent text-text-main text-sm font-body outline-none border rounded-lg px-3 py-2"
                    style={{ borderColor: 'var(--card-border)' }}
                    value={form.name}
                    maxLength={100}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-text-muted text-xs font-body block mb-1.5">Timezone</label>
                  <select
                    className="w-full text-text-main text-sm font-body outline-none border rounded-lg px-3 py-2"
                    style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}
                    value={form.timezone}
                    onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                  >
                    {!TIMEZONES.includes(form.timezone) && form.timezone && <option value={form.timezone}>{form.timezone}</option>}
                    {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-text-muted text-xs font-body block mb-1.5">Learning goal</label>
                <textarea
                  className="w-full bg-transparent text-text-main text-sm font-body outline-none border rounded-lg px-3 py-2 h-20 resize-none"
                  style={{ borderColor: 'var(--card-border)' }}
                  placeholder="e.g. Get to 85% on Grade 11 Functions before the June exam"
                  maxLength={500}
                  value={form.learning_goal}
                  onChange={(e) => setForm({ ...form, learning_goal: e.target.value })}
                />
              </div>

              <div className="flex items-end justify-between gap-4">
                <div>
                  <label className="text-text-muted text-xs font-body block mb-1.5">Daily question target</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className="w-24 bg-transparent text-text-main text-sm font-body outline-none border rounded-lg px-3 py-2"
                    style={{ borderColor: 'var(--card-border)' }}
                    value={form.daily_target}
                    onChange={(e) => setForm({ ...form, daily_target: e.target.value })}
                  />
                </div>
                <div className="flex items-center gap-3">
                  {saveMsg && (
                    <span className={`text-xs font-body ${saveMsg.ok ? 'text-emerald-400' : 'text-red-400'}`}>{saveMsg.text}</span>
                  )}
                  <button type="submit" className="btn-primary text-sm px-4 py-2" disabled={saving}>
                    {saving ? 'Saving…' : 'Save preferences'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* AI model routing (V2 #3) */}
          {modelInfo?.roles && (
            <div
              className="rounded-2xl p-6 space-y-4"
              style={{ background: 'var(--card-hi-bg)', border: '1px solid var(--card-border)' }}
            >
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary/70 text-base" style={{ fontVariationSettings: "'FILL' 1" }}>memory</span>
                <h3 className="sidebar-label">AI Models</h3>
                <span className="text-text-muted/40 text-[10px] font-body ml-auto">resets to defaults on server restart</span>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                {Object.entries(modelInfo.roles).map(([role, model]) => (
                  <div key={role}>
                    <label className="text-text-muted text-xs font-body block mb-1.5">{ROLE_LABELS[role] || role}</label>
                    <select
                      className="w-full text-text-main text-sm font-body outline-none border rounded-lg px-3 py-2"
                      style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}
                      value={model}
                      onChange={(e) => handleRoleModelChange(role, e.target.value)}
                    >
                      {modelInfo.models.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stat cards */}
          {stats && (
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: 'quiz',     label: 'Attempts',     value: stats.overall?.total_attempts ?? 0,                     color: '#c0c1ff' },
                { icon: 'percent',  label: 'Avg Score',    value: `${Math.round(stats.overall?.avg_score ?? 0)}%`,         color: '#34d399' },
                { icon: 'category', label: 'Concepts',     value: stats.by_concept?.length ?? 0,                          color: '#ffb783' },
              ].map(({ icon, label, value, color }) => (
                <div
                  key={label}
                  className="rounded-2xl p-5 flex flex-col gap-2 text-center"
                  style={{ background: 'var(--card-hi-bg)', border: '1px solid var(--card-border)' }}
                >
                  <span
                    className="material-symbols-outlined text-lg mx-auto"
                    style={{ color: color + 'aa', fontVariationSettings: "'FILL' 1, 'wght' 400" }}
                  >
                    {icon}
                  </span>
                  <p className="font-display text-2xl text-text-main">{value}</p>
                  <p className="text-text-muted text-xs font-body">{label}</p>
                </div>
              ))}
            </div>
          )}

          {/* Charts */}
          {stats?.overall?.total_attempts > 0 && (
            <div className="grid md:grid-cols-2 gap-4">
              <div
                className="rounded-2xl p-6"
                style={{ background: 'var(--card-hi-bg)', border: '1px solid var(--card-border)' }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-primary/70 text-base"
                    style={{ fontVariationSettings: "'FILL' 1" }}>radar</span>
                  <h3 className="sidebar-label">TAC Skill Profile</h3>
                </div>
                <SkillRadar data={stats.by_tac} />
              </div>
              <div
                className="rounded-2xl p-6"
                style={{ background: 'var(--card-hi-bg)', border: '1px solid var(--card-border)' }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-accent/70 text-base"
                    style={{ fontVariationSettings: "'FILL' 1" }}>bar_chart</span>
                  <h3 className="sidebar-label">By concept</h3>
                </div>
                <PerformanceChart data={stats.by_concept} />
              </div>
            </div>
          )}

          {/* Concept table */}
          {stats?.by_concept?.length > 0 && (
            <div
              className="rounded-2xl p-6"
              style={{ background: 'var(--card-hi-bg)', border: '1px solid var(--card-border)' }}
            >
              <div className="flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-text-muted/60 text-base"
                  style={{ fontVariationSettings: "'FILL' 0, 'wght' 300" }}>list</span>
                <h3 className="sidebar-label">All concepts</h3>
              </div>
              <div className="space-y-4">
                {stats.by_concept.map((c) => (
                  <div key={c.concept + c.tac_type}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-text-main text-sm font-body">{c.concept}</span>
                        {c.tac_type && (
                          <span
                            className="tac-badge"
                            style={{ background: TAC_COLORS[c.tac_type] + '18', color: TAC_COLORS[c.tac_type] }}
                          >
                            {c.tac_type}
                          </span>
                        )}
                      </div>
                      <span className="text-text-muted text-xs font-body">
                        {Math.round(c.avg_score)}%
                      </span>
                    </div>
                    <div className="h-0.5 bg-surface-top rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${c.avg_score}%`,
                          background: c.avg_score < 40 ? '#f87171' : c.avg_score < 70 ? '#fbbf24' : '#34d399',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty state */}
          {!stats?.overall?.total_attempts && (
            <div
              className="rounded-2xl p-10 text-center"
              style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}
            >
              <p className="font-display text-xl text-text-muted italic mb-2">No sessions yet.</p>
              <p className="text-text-muted text-sm font-body">Complete study sessions to see your performance here.</p>
            </div>
          )}
        </div>
      }
    />
  );
}
