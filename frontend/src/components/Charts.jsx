import React from 'react';

const PALETTE = ['#22d3ee', '#10b981', '#f59e0b', '#a78bfa', '#f43f5e', '#38bdf8', '#f97316'];

export function TrendChart({ data = [] }) {
  if (!data.length) return <div className="empty-state">No trend data yet.</div>;

  const w = 520;
  const h = 190;
  const pad = 26;
  const maxVal = Math.max(1, ...data.map((d) => Number(d.revenue || 0)));

  const points = data.map((d, i) => {
    const x = pad + (i / Math.max(1, data.length - 1)) * (w - pad * 2);
    const y = h - pad - (Number(d.revenue || 0) / maxVal) * (h - pad * 2);
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${h - pad} L ${points[0].x} ${h - pad} Z`;

  return (
    <div className="chart-box">
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto' }}>
        <defs>
          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((t, idx) => {
          const y = h - pad - t * (h - pad * 2);
          return <line key={idx} x1={pad} x2={w - pad} y1={y} y2={y} stroke="rgba(148,163,184,0.12)" strokeDasharray="4 4" />;
        })}
        <path d={areaPath} fill="url(#revGrad)" />
        <path d={linePath} fill="none" stroke="#22d3ee" strokeWidth="2.8" strokeLinejoin="round" />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="4.5" fill="#060a13" stroke="#22d3ee" strokeWidth="2.4" />
            <text x={p.x} y={h - 6} textAnchor="middle" fill="#64748b" fontSize="10.5">{p.day}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function DonutChart({ counts = {} }) {
  const entries = Object.entries(counts).filter(([, v]) => v > 0);
  const total = entries.reduce((sum, [, v]) => sum + v, 0);

  if (!total) return <div className="empty-state">No order distribution yet.</div>;

  const r = 56;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="donut-wrap">
      <svg width="150" height="150" viewBox="0 0 150 150">
        <circle cx="75" cy="75" r={r} fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="18" />
        {entries.map(([key, val], idx) => {
          const slice = (val / total) * circ;
          const el = (
            <circle
              key={key}
              cx="75"
              cy="75"
              r={r}
              fill="none"
              stroke={PALETTE[idx % PALETTE.length]}
              strokeWidth="18"
              strokeDasharray={`${slice} ${circ - slice}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 75 75)"
            />
          );
          offset += slice;
          return el;
        })}
        <text x="75" y="72" textAnchor="middle" fill="#f8fafc" fontSize="22" fontWeight="700">{total}</text>
        <text x="75" y="90" textAnchor="middle" fill="#64748b" fontSize="10">ORDERS</text>
      </svg>

      <div className="donut-legend">
        {entries.map(([key, val], idx) => (
          <div className="legend-row" key={key}>
            <span>
              <span className="legend-dot" style={{ background: PALETTE[idx % PALETTE.length] }} />
              {key}
            </span>
            <strong className="mono">{val}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BarGaugeList({ items = [] }) {
  if (!items.length) return <div className="empty-state">No warehouse utilization data.</div>;

  return (
    <div className="gauge-list">
      {items.map((w) => {
        const tone = w.percent >= 85 ? 'rose' : w.percent >= 70 ? 'amber' : '';
        return (
          <div key={w.code}>
            <div className="gauge-head">
              <span><strong>{w.code}</strong> · {w.city}</span>
              <span className="mono">{w.usedUnits}/{w.capacityUnits} ({w.percent}%)</span>
            </div>
            <div className="progress-rail">
              <div className={`progress-fill ${tone}`} style={{ width: `${Math.min(100, w.percent)}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
