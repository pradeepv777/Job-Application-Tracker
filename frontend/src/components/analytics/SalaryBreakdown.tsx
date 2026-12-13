import React from 'react';
import { DollarSign, TrendingUp, TrendingDown, Award } from 'lucide-react';
import { SalaryStats } from '../../types/analytics';
import { useCurrency } from '../../context/CurrencyContext';

interface SalaryBreakdownProps {
  salary: SalaryStats;
}

export const SalaryBreakdown: React.FC<SalaryBreakdownProps> = ({ salary }) => {
  const { formatCurrency } = useCurrency();

  const cards = [
    {
      title: 'Average Salary',
      value: formatCurrency(salary.average),
      icon: <DollarSign size={20} color="#2563eb" />,
      bg: 'var(--status-applied-bg)',
      desc: 'Mean compensation across your applications',
    },
    {
      title: 'Highest Salary Offered',
      value: formatCurrency(salary.highest),
      icon: <TrendingUp size={20} color="#059669" />,
      bg: 'var(--status-offer-bg)',
      desc: 'Top compensation package recorded',
    },
    {
      title: 'Lowest Salary',
      value: formatCurrency(salary.lowest),
      icon: <TrendingDown size={20} color="#d97706" />,
      bg: 'var(--status-interview-bg)',
      desc: 'Base compensation baseline in your pipeline',
    },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
      {cards.map((card) => (
        <div
          key={card.title}
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '2px solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.5rem',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              {card.title}
            </span>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: card.bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {card.icon}
            </div>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            {card.value}
          </div>
          <p style={{ fontSize: '0.775rem', color: 'var(--text-subtle)', marginTop: '0.4rem' }}>
            {card.desc}
          </p>
        </div>
      ))}
    </div>
  );
};
