import React from 'react';
import { ExternalLink, Heart, ShieldCheck } from 'lucide-react';
import { BRAND_CONFIG, REPOSITORY_CONFIG, SPONSOR_CONFIG } from '../config/veyraConfig';
import { GitHubIcon } from './GitHubIcon';

export const SponsorSection: React.FC = () => {
  return (
    <section
      id="sponsor"
      aria-labelledby="sponsor-veyra-heading"
      className="relative border-t border-white/[0.07]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
        <div className="relative overflow-hidden veyra-glass-card rounded-3xl p-7 sm:p-10 lg:p-12 border border-[#00B4FF]/20">
          {/* Subtle futuristic blue radial ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#0077E6]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#00B4FF]/12 blur-3xl"
          />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center gap-2 text-xs font-mono text-[#38E8FF]">
                <Heart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Official Project Funding · {BRAND_CONFIG.developer}</span>
              </div>

              <h2
                id="sponsor-veyra-heading"
                className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight"
              >
                {SPONSOR_CONFIG.title}
              </h2>

              <p className="text-sm sm:text-base text-[#C8CCE0] leading-relaxed max-w-2xl">
                {SPONSOR_CONFIG.description}
              </p>

              {/* Clear guidance directing visitors to the repository's Sponsor option */}
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#A5A9BC] pt-1">
                <ShieldCheck
                  className="w-4 h-4 text-[#38E8FF] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  {SPONSOR_CONFIG.githubSponsorGuidance}
                </p>
              </div>
            </div>

            {/* Right Action Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-[#090C18]/90 border border-white/[0.09] p-6 sm:p-7 space-y-4 shadow-[0_16px_48px_rgba(0,0,0,0.45)]">
                <div className="space-y-1">
                  <p className="text-xs font-mono text-[#38E8FF]">
                    {REPOSITORY_CONFIG.name}
                  </p>
                  <p className="text-sm font-medium text-white">
                    Choose an official way to support development
                  </p>
                </div>

                <div className="flex flex-col gap-3 pt-1">
                  <a
                    href={SPONSOR_CONFIG.githubRepositoryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#0066CC] via-[#0077E6] to-[#00B4FF] text-white font-semibold text-sm sm:text-base shadow-[0_0_28px_rgba(0,180,255,0.28)] hover:shadow-[0_0_38px_rgba(56,232,255,0.42)] hover:brightness-110 hover:-translate-y-0.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090C18]"
                  >
                    <GitHubIcon className="w-4 h-4 shrink-0" />
                    <span>{SPONSOR_CONFIG.primaryButtonLabel}</span>
                    <ExternalLink
                      className="w-4 h-4 shrink-0 opacity-85 group-hover:translate-x-0.5 transition-transform"
                      aria-hidden="true"
                    />
                  </a>

                  <a
                    href={SPONSOR_CONFIG.razorpayUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#101528] hover:bg-[#151C36] border border-[#00B4FF]/35 hover:border-[#38E8FF]/75 text-white font-semibold text-sm sm:text-base hover:-translate-y-0.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090C18]"
                  >
                    <Heart
                      className="w-4 h-4 text-[#38E8FF] shrink-0 group-hover:scale-110 transition-transform"
                      aria-hidden="true"
                    />
                    <span>{SPONSOR_CONFIG.secondaryButtonLabel}</span>
                    <ExternalLink
                      className="w-4 h-4 text-[#A5A9BC] group-hover:text-[#38E8FF] shrink-0 transition-colors"
                      aria-hidden="true"
                    />
                  </a>
                </div>

                <p className="text-[11px] font-mono text-[#A5A9BC] pt-1 leading-relaxed">
                  Opens official external links on GitHub or Razorpay in a new tab.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
