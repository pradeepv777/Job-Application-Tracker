import React from 'react';
import { DashboardData } from '../../types/dashboard';

interface StatusDistributionChartProps {
  data: DashboardData;
}

export const StatusDistributionChart: React.FC<StatusDistributionChartProps> = ({ data }) => {
  const { total_applications, applied, interview, offer, rejected } = data;

  if (total_applications === 0) {
    return (
      <div
        style={{
          padding: '1.25rem 0',
          color: 'var(--text-muted)',
          fontSize: '0.875rem',
        }}
      >
        No applications to visualize yet.
      </div>
    );
  }

  const items = [
    { label: 'Applied', count: applied, color: '#a3a09a' },
    { label: 'Interview', count: interview, color: '#595753' },
    { label: 'Offer', count: offer, color: 'var(--accent)' },
    { label: 'Rejected', count: rejected, color: '#d8d4ce' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', paddingTop: '0.25rem' }}>
      {/* Horizontal segmented pipeline bar (matches Figma Ink + Indigo) */}
      <div
        style={{
          display: 'flex',
          gap: '3px',
          height: '8px',
          width: '100%',
          overflow: 'hidden',
          borderRadius: '4px',
          backgroundColor: 'var(--bg-subtle)',
        }}
        role="img"
        aria-label={`Pipeline: ${applied} Applied, ${interview} Interview, ${offer} Offer, ${rejected} Rejected`}
      >
        {items.map((item) => {
          if (item.count === 0) return null;
          return (
            <div
              key={item.label}
              title={`${item.label}: ${item.count}`}
              style={{
                flexGrow: item.count,
                backgroundColor: item.color,
                borderRadius: '2px',
                transition: 'flex-grow 0.3s ease',
              }}
            />
          );
        })}
      </div>

      {/* Inline Legend */}
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '1.1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        {items.map((item) => (
          <div key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '2px',
                backgroundColor: item.color,
                flexShrink: 0,
              }}
            />
            <span>{item.label}</span>
            <strong className="tabular-num" style={{ color: 'var(--text-main)', fontWeight: 600 }}>
              {item.count}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
};
