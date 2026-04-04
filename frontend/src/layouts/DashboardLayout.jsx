import React from 'react';
import TopBar from '../components/layout/TopBar';

export default function DashboardLayout({ left, center, right, showSearch = false, onNavigate }) {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)' }}>
      <TopBar showSearch={showSearch} onNavigate={onNavigate} />

      <div className="flex flex-1 overflow-hidden" style={{ height: 'calc(100vh - 4rem)' }}>

        {/* Left sidebar — 240px, visible on lg+ */}
        {left && (
          <aside
            className="hidden lg:flex flex-col w-60 shrink-0 overflow-y-auto relative"
            style={{
              background: 'var(--surface)',
              borderRight: '1px solid var(--card-border)',
            }}
          >
            {left}
          </aside>
        )}

        {/* Center — scrollable main content */}
        <main className="flex-1 overflow-y-auto">
          {center}
        </main>

        {/* Right sidebar — 256px, visible on xl+ */}
        {right && (
          <aside
            className="hidden xl:flex flex-col w-64 shrink-0 overflow-y-auto"
            style={{
              background: 'var(--surface)',
              borderLeft: '1px solid var(--card-border)',
            }}
          >
            {right}
          </aside>
        )}
      </div>
    </div>
  );
}
