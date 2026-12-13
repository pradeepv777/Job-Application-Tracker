import React from 'react';
import { ApplicationStatus } from '../../types/application';
import { InterviewResult } from '../../types/interview';

interface BadgeProps {
  status: ApplicationStatus | InterviewResult | string;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ status, className = '' }) => {
  const normalized = status.toLowerCase();

  return (
    <span className={`badge badge-${normalized} ${className}`}>
      {status}
    </span>
  );
};
