import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  message?: string;
  size?: number;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  message = 'Loading...',
  size = 28,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3.5rem 1rem',
        gap: '0.75rem',
      }}
    >
      <Loader2 size={size} className="spinner" color="var(--text-main)" />
      {message && (
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {message}
        </span>
      )}
    </div>
  );
};
