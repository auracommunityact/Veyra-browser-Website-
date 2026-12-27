import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import {
  FOOTER_NAV_ITEMS,
  NAV_ITEMS,
  REPOSITORY_CONFIG,
  type PageRoute,
} from '../config/veyraConfig';
import { VeyraLogo } from './VeyraLogo';
import { RouteLink } from './RouteLink';
import { GitHubIcon } from './GitHubIcon';

interface NavbarProps {
  currentPage: PageRoute | 'not-found';
  onNavigate: (page: PageRoute) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPage, onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const handleLinkClick = (page: PageRoute) => {
    setMobileMenuOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#080910]/85 backdrop-blur-xl border-b border-white/[0.07]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <RouteLink
          to="home"
          onNavigate={handleLinkClick}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] rounded-lg"
          aria-label="VEYRA Browser Home"
        >
          <VeyraLogo variant="transparent" className="w-8 h-8 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-white">
            VEYRA
          </span>
        </RouteLink>

        {/* Zone 2: Primary Navigation Links */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-4 xl:gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentPage === item.id ||
              (item.id === 'documentation' &&
                (currentPage === 'privacy-policy' || currentPage === 'terms-of-service'));
            return (
              <RouteLink
                key={item.id}
                to={item.id}
                onNavigate={handleLinkClick}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-[13px] xl:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] rounded ${
                  isActive ? 'text-white' : 'text-[#A5A9BC] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-1 h-[2px] rounded-full bg-gradient-to-r from-[#8B5CF6] via-[#00B4FF] to-[#38E8FF]"
                  />
                )}
              </RouteLink>
            );
          })}
        </nav>

        {/* Zone 3: GitHub Repository Button + Mobile Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href={REPOSITORY_CONFIG.links.repository}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View VEYRA-Browser-Android on GitHub (opens in a new tab)"
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#161B22] hover:bg-[#21262D] border border-white/15 hover:border-[#38E8FF]/50 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
          >
            <GitHubIcon className="w-4 h-4 text-white shrink-0" />
            <span>GitHub</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden w-11 h-11 rounded-xl flex items-center justify-center text-[#A5A9BC] hover:text-white bg-[#10121D] border border-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden bg-[#0C0E17]/98 backdrop-blur-xl border-b border-white/10 px-5 py-4 space-y-3"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {FOOTER_NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <RouteLink
                  key={item.id}
                  to={item.id}
                  onNavigate={handleLinkClick}
                  aria-current={isActive ? 'page' : undefined}
                  className={`block w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#10121D] text-[#38E8FF] border border-[#38E8FF]/30'
                      : 'text-[#A5A9BC] hover:text-white hover:bg-[#10121D]/70'
                  }`}
                >
                  {item.label}
                </RouteLink>
              );
            })}
          </nav>

          <div className="pt-2 border-t border-white/[0.08]">
            <a
              href={REPOSITORY_CONFIG.links.repository}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold text-white bg-[#161B22] hover:bg-[#21262D] border border-white/15 transition-colors"
            >
              <GitHubIcon className="w-4 h-4 text-white shrink-0" />
              <span>View on GitHub</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
