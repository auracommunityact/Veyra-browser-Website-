import React from 'react';
import { Home, Compass, Download, ShieldCheck } from 'lucide-react';
import type { PageRoute } from '../config/veyraConfig';
import { RouteLink } from '../components/RouteLink';
import { VeyraLogo } from '../components/VeyraLogo';

interface NotFoundPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ onNavigate }) => {
  return (
    <section className="max-w-3xl mx-auto px-5 sm:px-8 py-20 sm:py-28 text-center space-y-6">
      <div className="flex justify-center">
        <VeyraLogo variant="transparent" className="w-14 h-14" />
      </div>

      <p className="text-xs font-mono text-[#38E8FF]">Error 404 · Page Not Found</p>

      <h1
        className="font-display font-bold tracking-tight text-white"
        style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)', textWrap: 'balance' }}
      >
        This Page Does Not Exist
      </h1>

      <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed max-w-xl mx-auto">
        The URL you opened is not an active page on the official VEYRA Browser website. Use the
        links below to return home or browse our documentation.
      </p>

      <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
        <RouteLink
          to="home"
          onNavigate={onNavigate}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 transition-all whitespace-nowrap"
        >
          <Home className="w-4 h-4 shrink-0" />
          <span>Back to Home</span>
        </RouteLink>

        <RouteLink
          to="features"
          onNavigate={onNavigate}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors whitespace-nowrap"
        >
          <Compass className="w-4 h-4 text-[#38E8FF] shrink-0" />
          <span>Features</span>
        </RouteLink>

        <RouteLink
          to="download"
          onNavigate={onNavigate}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors whitespace-nowrap"
        >
          <Download className="w-4 h-4 text-[#38E8FF] shrink-0" />
          <span>Download Center</span>
        </RouteLink>

        <RouteLink
          to="privacy"
          onNavigate={onNavigate}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors whitespace-nowrap"
        >
          <ShieldCheck className="w-4 h-4 text-[#38E8FF] shrink-0" />
          <span>Privacy &amp; Security</span>
        </RouteLink>
      </div>
    </section>
  );
};
