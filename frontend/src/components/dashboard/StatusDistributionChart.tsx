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
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '240px',
          color: 'var(--text-muted)',
          fontSize: '0.875rem',
        }}
      >
        <span>No applications to visualize yet.</span>
      </div>
    );
  }

  const items = [
    { label: 'Applied', count: applied, color: '#3b82f6' },
    { label: 'Interview', count: interview, color: '#8b5cf6' },
    { label: 'Offer', count: offer, color: '#10b981' },
    { label: 'Rejected', count: rejected, color: '#f43f5e' },
  ];

  // Calculate SVG donut segments
  const size = 180;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        flexWrap: 'wrap',
        gap: '1.5rem',
        padding: '1rem 0',
      }}
    >
      {/* SVG Donut Chart */}
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {items.map((item) => {
            if (item.count === 0) return null;
            const percent = item.count / total_applications;
            const strokeDasharray = `${percent * circumference} ${circumference}`;
            const strokeDashoffset = -cumulativePercent * circumference;
            cumulativePercent += percent;

            return (
              <circle
                key={item.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                style={{
                  transform: 'rotate(-90deg)',
                  transformOrigin: '50% 50%',
                  transition: 'stroke-dasharray 0.4s ease',
                }}
              />
            );
          })}
        </svg>

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <span style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-main)' }}>
            {total_applications}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Applications
          </span>
        </div>
      </div>

      {/* Legend & Percentages */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', minWidth: '180px' }}>
        {items.map((item) => {
          const percent = total_applications > 0 ? Math.round((item.count / total_applications) * 100) : 0;
          return (
            <div
              key={item.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                fontSize: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: item.color,
                  }}
                />
                <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>{item.label}</span>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', color: 'var(--text-muted)' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.count}</span>
                <span>({percent}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
