import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { PageRoute } from '../config/veyraConfig';
import { RouteLink } from './RouteLink';

interface BreadcrumbsProps {
  currentLabel: string;
  onNavigate: (page: PageRoute) => void;
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  currentLabel,
  onNavigate,
}) => {
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex items-center gap-1.5 text-xs text-[#A5A9BC]">
        <li>
          <RouteLink
            to="home"
            onNavigate={onNavigate}
            className="hover:text-white transition-colors focus-visible:outline-none focus-visible:underline"
          >
            Home
          </RouteLink>
        </li>
        <li aria-hidden="true">
          <ChevronRight className="w-3.5 h-3.5 text-white/30" />
        </li>
        <li aria-current="page" className="text-[#38E8FF] font-medium">
          {currentLabel}
        </li>
      </ol>
    </nav>
  );
};
