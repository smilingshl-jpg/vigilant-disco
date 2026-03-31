import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { performanceService } from '../services/performanceService';
import PerformanceChart from '../components/analytics/PerformanceChart';
import SkillRadar from '../components/analytics/SkillRadar';

const TAC_COLORS = { K: '#60a5fa', A: '#34d399', T: '#f472b6', C: '#fbbf24' };

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    performanceService.getStats().then(setStats).catch(console.error);
  }, []);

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
              background: 'linear-gradient(135deg, rgba(128,131,255,0.1) 0%, rgba(19,27,46,0.8) 100%)',
              border: '1px solid rgba(192,193,255,0.12)',
            }}
          >
            <div className="flex items-center gap-4">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-semibold font-body"
                style={{ background: 'linear-gradient(135deg,#8083ff,#c0c1ff)', color: '#fff' }}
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
                  style={{ background: 'rgba(19,27,46,0.8)', border: '1px solid rgba(255,255,255,0.05)' }}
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
                style={{ background: 'rgba(19,27,46,0.8)', border: '1px solid rgba(255,255,255,0.05)' }}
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
                style={{ background: 'rgba(19,27,46,0.8)', border: '1px solid rgba(255,255,255,0.05)' }}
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
              style={{ background: 'rgba(19,27,46,0.8)', border: '1px solid rgba(255,255,255,0.05)' }}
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
              style={{ background: 'rgba(19,27,46,0.6)', border: '1px solid rgba(255,255,255,0.05)' }}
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
