import React from 'react';
import { ExternalLink, Heart } from 'lucide-react';
import {
  BRAND_CONFIG,
  FOOTER_NAV_ITEMS,
  REPOSITORY_CONFIG,
  SPONSOR_CONFIG,
  SUPPORT_CONFIG,
  type PageRoute,
} from '../config/veyraConfig';
import { VeyraLogo } from './VeyraLogo';
import { RouteLink } from './RouteLink';
import { GitHubIcon } from './GitHubIcon';

export type LegalDocType = 'privacy-policy' | 'terms';

interface FooterProps {
  currentPage: PageRoute | 'not-found';
  onNavigate: (page: PageRoute) => void;
  onOpenLegal: (doc: LegalDocType) => void;
}

export const Footer: React.FC<FooterProps> = ({
  currentPage,
  onNavigate,
  onOpenLegal,
}) => {
  return (
    <footer className="border-t border-white/[0.08] bg-[#07080E]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Brand Summary */}
          <div className="md:col-span-4 space-y-3">
            <RouteLink
              to="home"
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] rounded-lg"
            >
              <VeyraLogo variant="transparent" className="w-8 h-8 shrink-0" />
              <span className="font-display text-lg font-bold tracking-tight text-white">
                {BRAND_CONFIG.name}
              </span>
            </RouteLink>
            <p className="text-sm text-[#A5A9BC] max-w-sm leading-relaxed">
              {BRAND_CONFIG.description}
            </p>
            <p className="text-xs font-mono text-[#A5A9BC]">
              {BRAND_CONFIG.projectStatusLabel}
            </p>
          </div>

          {/* Site Navigation */}
          <div className="md:col-span-3 space-y-3">
            <p className="text-xs font-semibold text-white">Website</p>
            <nav
              aria-label="Footer navigation"
              className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm"
            >
              {FOOTER_NAV_ITEMS.map((item) => {
                const isActive = currentPage === item.id;
                return (
                  <RouteLink
                    key={item.id}
                    to={item.id}
                    onNavigate={onNavigate}
                    aria-current={isActive ? 'page' : undefined}
                    className={`transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:underline ${
                      isActive
                        ? 'text-[#38E8FF] font-medium'
                        : 'text-[#A5A9BC] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </RouteLink>
                );
              })}
            </nav>
          </div>

          {/* GitHub Repository Docs */}
          <div className="md:col-span-2 space-y-2.5 text-xs">
            <p className="font-semibold text-white">Repository Docs</p>
            <ul className="space-y-2 text-[#A5A9BC]">
              <li>
                <a
                  href={REPOSITORY_CONFIG.links.readme}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  README.md
                </a>
              </li>
              <li>
                <a
                  href={REPOSITORY_CONFIG.links.roadmap}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  ROADMAP.md
                </a>
              </li>
              <li>
                <a
                  href={REPOSITORY_CONFIG.links.changelog}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  CHANGELOG.md
                </a>
              </li>
              <li>
                <a
                  href={REPOSITORY_CONFIG.links.contributing}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  CONTRIBUTING.md
                </a>
              </li>
              <li>
                <a
                  href={REPOSITORY_CONFIG.links.security}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  SECURITY.md
                </a>
              </li>
            </ul>
          </div>

          {/* Organization & Links */}
          <div className="md:col-span-3 space-y-2.5 text-sm">
            <p className="text-xs font-semibold text-white">{BRAND_CONFIG.developer}</p>
            <div className="flex flex-col gap-2 text-xs font-mono">
              <a
                href={SUPPORT_CONFIG.productWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#38E8FF] hover:text-white transition-colors w-fit"
              >
                <span>{BRAND_CONFIG.productDomain}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
              <a
                href={SUPPORT_CONFIG.developerWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#A5A9BC] hover:text-white transition-colors w-fit"
              >
                <span>{BRAND_CONFIG.developerDomain}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
              <a
                href={REPOSITORY_CONFIG.links.repository}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-white hover:text-[#38E8FF] transition-colors w-fit pt-0.5"
              >
                <GitHubIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{REPOSITORY_CONFIG.name}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
              <a
                href={SPONSOR_CONFIG.razorpayUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#38E8FF] hover:text-white transition-colors w-fit pt-0.5 focus-visible:outline-none focus-visible:underline"
              >
                <Heart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Sponsor VEYRA</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Copyright Row */}
        <div className="pt-6 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#A5A9BC]">
          <p>
            © {BRAND_CONFIG.copyrightYear} {BRAND_CONFIG.developer}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a
              href={REPOSITORY_CONFIG.links.privacyPolicy}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors focus-visible:outline-none focus-visible:underline"
            >
              Privacy Policy (GitHub)
            </a>
            <a
              href={REPOSITORY_CONFIG.links.termsOfUse}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors focus-visible:outline-none focus-visible:underline"
            >
              Terms of Use (GitHub)
            </a>
            <RouteLink
              to="delete-account"
              onNavigate={onNavigate}
              className="hover:text-white transition-colors focus-visible:outline-none focus-visible:underline"
            >
              Delete Account
            </RouteLink>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy-policy')}
              className="hover:text-white transition-colors focus-visible:outline-none focus-visible:underline"
            >
              Summary
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-white transition-colors focus-visible:outline-none focus-visible:underline"
            >
              Terms Summary
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
