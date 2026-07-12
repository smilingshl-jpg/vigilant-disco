import React from 'react';

// V2 #10 — calendar-style grid: last 42 days as columns, concepts as rows,
// cell colour = that day's average score for the concept.
const DAYS = 42;

function scoreColor(avg) {
  if (avg == null) return 'var(--surface-top)';
  if (avg < 40) return 'rgba(248,113,113,0.75)';
  if (avg < 60) return 'rgba(251,191,36,0.65)';
  if (avg < 80) return 'rgba(52,211,153,0.45)';
  return 'rgba(52,211,153,0.9)';
}

export default function SkillHeatmap({ data }) {
  if (!data?.concepts?.length) {
    return <p className="text-text-muted/60 text-xs font-body">Answer questions over a few days to build your heatmap.</p>;
  }

  const dates = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(Date.now() - (DAYS - 1 - i) * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });

  // concept -> date -> cell
  const lookup = {};
  for (const row of data.concepts) {
    lookup[row.concept] = {};
    for (const day of row.days) lookup[row.concept][day.date] = day;
  }

  return (
    <div className="overflow-x-auto">
      <div className="inline-block min-w-full">
        {data.concepts.map((row) => (
          <div key={row.concept} className="flex items-center gap-2 mb-1.5">
            <span className="text-text-muted text-[11px] font-body w-28 flex-shrink-0 truncate text-right" title={row.concept}>
              {row.concept}
            </span>
            <div className="flex gap-[3px]">
              {dates.map((date) => {
                const cell = lookup[row.concept][date];
                return (
                  <div
                    key={date}
                    className="w-2.5 h-2.5 rounded-[3px]"
                    style={{ background: scoreColor(cell?.avg_score) }}
                    title={cell ? `${date} · ${row.concept}: ${cell.avg_score}% over ${cell.count} question${cell.count > 1 ? 's' : ''}` : `${date} — no activity`}
                  />
                );
              })}
            </div>
          </div>
        ))}
        {/* Legend */}
        <div className="flex items-center gap-2 mt-3" style={{ marginLeft: '7.5rem' }}>
          <span className="text-text-muted/50 text-[10px] font-body">Low</span>
          {[30, 50, 70, 90].map((v) => (
            <div key={v} className="w-2.5 h-2.5 rounded-[3px]" style={{ background: scoreColor(v) }} />
          ))}
          <span className="text-text-muted/50 text-[10px] font-body">High</span>
          <span className="text-text-muted/40 text-[10px] font-body ml-3">Last 6 weeks · hover a cell for details</span>
        </div>
      </div>
    </div>
  );
}
