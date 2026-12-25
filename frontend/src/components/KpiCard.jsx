import React from 'react';

export default function KpiCard({ label, value, meta, accent, bars = [] }) {
  return (
    <article className="kpi-card" style={{ '--accent': accent }}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-meta">{meta}</div>
      <div className="kpi-bars">
        {bars.map((height, idx) => (
          <span key={idx} style={{ height: `${height}%` }} />
        ))}
      </div>
    </article>
  );
}
