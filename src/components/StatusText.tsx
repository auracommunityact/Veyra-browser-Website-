import React from 'react';
import type { ProjectStatus } from '../config/veyraConfig';

interface StatusTextProps {
  status: ProjectStatus;
  prefix?: string;
  className?: string;
}

const STATUS_TONE: Record<ProjectStatus, string> = {
  Available: 'text-[#38E8FF]',
  Implemented: 'text-[#38E8FF]',
  Beta: 'text-[#34D399]',
  'In Development': 'text-[#60A5FA]',
  Planned: 'text-[#C4B5FD]',
};

/**
 * Unboxed typographic status label adhering strictly to verified availability
 * states: Available, Implemented, Beta, In Development, and Planned.
 */
export const StatusText: React.FC<StatusTextProps> = ({ status, prefix, className = '' }) => {
  return (
    <span className={`text-xs font-mono whitespace-nowrap ${STATUS_TONE[status]} ${className}`}>
      {prefix ? `${prefix} · ` : ''}
      {status}
    </span>
  );
};
