import React from 'react';
import TopBar from '../components/layout/TopBar';

export default function DashboardLayout({ left, center, right, showSearch = false }) {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#0b1326' }}>
      <TopBar showSearch={showSearch} />

      <div className="flex flex-1 overflow-hidden" style={{ height: 'calc(100vh - 4rem)' }}>

        {/* Left sidebar — 240px, visible on lg+ */}
        {left && (
          <aside
            className="hidden lg:flex flex-col w-60 shrink-0 overflow-y-auto relative"
            style={{
              background: '#0f172a',
              borderRight: '1px solid rgba(255,255,255,0.05)',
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
              background: '#0f172a',
              borderLeft: '1px solid rgba(255,255,255,0.05)',
            }}
          >
            {right}
          </aside>
        )}
      </div>
    </div>
  );
}
