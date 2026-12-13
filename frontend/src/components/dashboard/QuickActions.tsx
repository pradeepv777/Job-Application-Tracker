import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, ListFilter, CalendarPlus, FileUp, ArrowRight } from 'lucide-react';

interface QuickActionsProps {
  onAddApplication: () => void;
  onAddInterview: () => void;
}

export const QuickActions: React.FC<QuickActionsProps> = ({
  onAddApplication,
  onAddInterview,
}) => {
  const navigate = useNavigate();

  const actions = [
    {
      title: 'Add Application',
      desc: 'Record a new job submission',
      icon: <Plus size={20} color="#2563eb" />,
      onClick: onAddApplication,
      bg: 'var(--status-applied-bg)',
    },
    {
      title: 'View Applications',
      desc: 'Search, filter, and track pipeline',
      icon: <ListFilter size={20} color="#059669" />,
      onClick: () => navigate('/applications'),
      bg: 'var(--status-offer-bg)',
    },
    {
      title: 'Schedule Interview',
      desc: 'Log rounds, dates, and feedback',
      icon: <CalendarPlus size={20} color="#7c3aed" />,
      onClick: onAddInterview,
      bg: 'var(--status-interview-bg)',
    },
    {
      title: 'Manage Resume',
      desc: 'Upload or download your latest PDF',
      icon: <FileUp size={20} color="#d97706" />,
      onClick: () => navigate('/resume'),
      bg: 'var(--bg-subtle)',
    },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '1rem',
      }}
    >
      {actions.map((action) => (
        <div
          key={action.title}
          onClick={action.onClick}
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '2px solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.25rem',
            boxShadow: 'var(--shadow-card)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            transition: 'all var(--transition-fast)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#cbd5e1';
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = 'var(--shadow-md)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-subtle)';
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: action.bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {action.icon}
            </div>
            <div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
                {action.title}
              </h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                {action.desc}
              </p>
            </div>
          </div>

          <ArrowRight size={16} color="#94a3b8" />
        </div>
      ))}
    </div>
  );
};
