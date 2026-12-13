import React from 'react';
import { InterviewRead } from '../../types/interview';
import { Badge } from '../ui/Badge';
import { Calendar, Clock, User, FileText, Edit2, Trash2, Building } from 'lucide-react';

interface InterviewCardProps {
  interview: InterviewRead;
  companyName?: string;
  roleTitle?: string;
  onEdit: (interview: InterviewRead) => void;
  onDelete: (interview: InterviewRead) => void;
}

export const InterviewCard: React.FC<InterviewCardProps> = ({
  interview,
  companyName,
  roleTitle,
  onEdit,
  onDelete,
}) => {
  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        border: '2px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.25rem 1.5rem',
        boxShadow: 'var(--shadow-card)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.85rem',
        transition: 'box-shadow var(--transition-fast)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          {companyName && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: 'var(--accent)',
                marginBottom: '0.2rem',
              }}
            >
              <Building size={14} />
              <span>
                {companyName} {roleTitle ? `— ${roleTitle}` : ''}
              </span>
            </div>
          )}
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
            {interview.round}
          </h3>
        </div>

        <Badge status={interview.result} />
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1.25rem',
          fontSize: '0.825rem',
          color: 'var(--text-muted)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Calendar size={15} color="#64748b" />
          <span>{interview.date}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Clock size={15} color="#64748b" />
          <span>{interview.time.substring(0, 5)}</span>
        </div>

        {interview.interviewer && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <User size={15} color="#64748b" />
            <span>{interview.interviewer}</span>
          </div>
        )}
      </div>

      {interview.notes && (
        <div
          style={{
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '0.75rem 1rem',
            fontSize: '0.825rem',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem',
          }}
        >
          <FileText size={15} style={{ marginTop: '2px', flexShrink: 0, color: '#94a3b8' }} />
          <span>{interview.notes}</span>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: '0.5rem',
          paddingTop: '0.5rem',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => onEdit(interview)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
        >
          <Edit2 size={14} />
          <span>Edit</span>
        </button>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => onDelete(interview)}
          style={{ color: '#e11d48', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
        >
          <Trash2 size={14} />
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
};
