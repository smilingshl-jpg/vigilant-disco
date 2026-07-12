import React from 'react';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts';

const TAC_LABELS = { K: 'Knowledge', A: 'Application', T: 'Thinking', C: 'Communication' };

export default function SkillRadar({ data }) {
  if (!data) return <p className="text-text-muted text-sm text-center py-6">No data yet.</p>;

  const chartData = Object.entries(TAC_LABELS).map(([key, label]) => ({
    tac: label,
    score: data[key] ?? 0,
  }));

  const hasData = chartData.some((d) => d.score > 0);
  if (!hasData) return <p className="text-text-muted text-sm text-center py-6">No TAC data yet.</p>;

  return (
    <ResponsiveContainer width="100%" height={160}>
      <RadarChart data={chartData} margin={{ top: 8, right: 20, left: 20, bottom: 8 }}>
        <PolarGrid stroke="var(--border)" />
        <PolarAngleAxis
          dataKey="tac"
          tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'Plus Jakarta Sans' }}
        />
        <Tooltip
          contentStyle={{ background: 'var(--surface-top)', border: 'none', borderRadius: 8, fontSize: 12, color: 'var(--text)' }}
          formatter={(v) => [`${v}%`, 'Score']}
        />
        <Radar
          dataKey="score"
          stroke="var(--primary)"
          fill="var(--primary)"
          fillOpacity={0.15}
          strokeWidth={1.5}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
