import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

function getColor(score) {
  if (score >= 70) return '#34d399';
  if (score >= 50) return '#fbbf24';
  return '#f87171';
}

export default function PerformanceChart({ data }) {
  if (!data || data.length === 0) {
    return <p className="text-text-muted text-sm text-center py-6">No data yet.</p>;
  }

  const chartData = data.slice(0, 8).map((d) => ({
    name: d.concept?.length > 12 ? d.concept.slice(0, 12) + '…' : d.concept,
    score: Math.round(d.avg_score),
  }));

  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
        <XAxis
          dataKey="name"
          tick={{ fill: '#c7c4d7', fontSize: 10, fontFamily: 'Work Sans' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          domain={[0, 100]}
          tick={{ fill: '#c7c4d7', fontSize: 10 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          contentStyle={{ background: '#222a3d', border: 'none', borderRadius: 8, fontSize: 12, color: '#dae2fd' }}
          cursor={{ fill: 'rgba(192,193,255,0.05)' }}
          formatter={(v) => [`${v}%`, 'Score']}
        />
        <Bar dataKey="score" radius={[4, 4, 0, 0]}>
          {chartData.map((entry, i) => (
            <Cell key={i} fill={getColor(entry.score)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
