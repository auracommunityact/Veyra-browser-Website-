import React from 'react';
import type { PageRoute } from '../config/veyraConfig';
import { getRouteBrowserPath } from '../config/seoConfig';

interface RouteLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: PageRoute;
  onNavigate: (page: PageRoute) => void;
}

/**
 * Crawlable anchor link that exposes canonical href paths to search engines and
 * supports native modifier clicks (Cmd/Ctrl/Shift/middle-click) while providing
 * smooth client-side SPA transitions on normal left clicks.
 */
export const RouteLink: React.FC<RouteLinkProps> = ({
  to,
  onNavigate,
  onClick,
  children,
  ...rest
}) => {
  const href = getRouteBrowserPath(to);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    onNavigate(to);
  };

  return (
    <a href={href} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
};
