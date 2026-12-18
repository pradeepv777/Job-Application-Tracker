import React from 'react';
import { AnimatedNumber } from './AnimatedNumber';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  iconBg?: string;
  iconColor?: string;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  iconBg = 'var(--bg-subtle)',
  className = '',
}) => {
  return (
    <div className={`stat-card ${className}`}>
      <div className="stat-header">
        <span className="stat-title">{title}</span>
        {icon && (
          <div className="stat-icon-wrapper" style={{ backgroundColor: iconBg }}>
            {icon}
          </div>
        )}
      </div>
      <div className="stat-value">
        {typeof value === 'number' ? <AnimatedNumber value={value} /> : value}
      </div>
      {subtitle && <div className="stat-subtitle">{subtitle}</div>}
    </div>
  );
};
