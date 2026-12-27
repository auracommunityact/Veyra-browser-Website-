import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Compass,
  Cpu,
  ExternalLink,
  EyeOff,
  FolderDown,
  FlaskConical,
  HelpCircle,
  Info,
  KeyRound,
  Layers,
  Map,
  RefreshCw,
  Search,
  ShieldBan,
  ShieldCheck,
  Sparkles,
  Tag,
  type LucideIcon,
} from 'lucide-react';
import heroBrowserImg from '../assets/images/veyra_hero_android_browser_1798362490314.jpg';
import {
  BRAND_CONFIG,
  CLOSED_BETA_2027_SCHEDULE,
  LATEST_UPDATES,
  type PageRoute,
  type ProjectStatus,
} from '../config/veyraConfig';
import { ClosedBetaCountdown } from '../components/ClosedBetaCountdown';
import { GooglePlayBadge } from '../components/GooglePlayBadge';
import { RouteLink } from '../components/RouteLink';
import { SponsorSection } from '../components/SponsorSection';
import { StatusText } from '../components/StatusText';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
}

interface OverviewCardItem {
  id: string;
  title: string;
  description: string;
  route: PageRoute;
  customHref?: string;
  icon: LucideIcon;
}

interface FeaturePreviewItem {
  id: string;
  title: string;
  description: string;
  status: ProjectStatus;
  icon: LucideIcon;
}

interface BenefitItem {
  index: string;
  title: string;
  description: string;
  status?: ProjectStatus;
  icon: LucideIcon;
}

const SITE_OVERVIEW_CARDS: OverviewCardItem[] = [
  {
    id: 'features',
    title: 'Features',
    description: 'Explore VEYRA Browser features and capabilities.',
    route: 'features',
    icon: Sparkles,
  },
  {
    id: 'about',
    title: 'About VEYRA',
    description: 'Discover the vision and mission behind VEYRA Browser.',
    route: 'about',
    icon: Info,
  },
  {
    id: 'technology',
    title: 'Technology',
    description: "Learn about VEYRA's publicly documented technology and architecture.",
    route: 'technology',
    icon: Cpu,
  },
  {
    id: 'roadmap',
    title: 'Roadmap',
    description: 'Follow the development journey and upcoming improvements.',
    route: 'roadmap',
    icon: Map,
  },
  {
    id: 'privacy',
    title: 'Privacy Policy',
    description: 'Understand how VEYRA handles user privacy and data.',
    route: 'privacy',
    icon: ShieldCheck,
  },
  {
    id: 'closed-beta',
    title: 'Closed Beta',
    description: 'Apply to participate in the VEYRA Browser Closed Beta program.',
    route: 'closed-beta',
    icon: FlaskConical,
  },
  {
    id: 'release-status',
    title: 'Release Status',
    description: 'Check the current public release and testing availability.',
    route: 'download',
    customHref: '/release-status/',
    icon: Tag,
  },
  {
    id: 'support',
    title: 'Support',
    description: 'Get assistance and submit feedback.',
    route: 'support',
    icon: HelpCircle,
  },
];

const FEATURE_PREVIEW_ITEMS: FeaturePreviewItem[] = [
  {
    id: 'modern-interface',
    title: 'Modern Browser Interface',
    description:
      'Clean, distraction-free Android interface crafted for comfortable one-handed everyday browsing.',
    status: 'Available',
    icon: Compass,
  },
  {
    id: 'search-address-bar',
    title: 'Website Search & Address Bar',
    description:
      'Unified web search and URL navigation powered by Mozilla GeckoView with responsive feedback.',
    status: 'Available',
    icon: Search,
  },
  {
    id: 'multiple-tabs',
    title: 'Multiple Browser Tabs',
    description:
      'Create, switch, and organize multiple browsing sessions with dedicated GeckoView lifecycle handling.',
    status: 'Available',
    icon: Layers,
  },
  {
    id: 'ghost-mode',
    title: 'Ghost Mode Private Browsing',
    description:
      'Dedicated private sessions isolated from standard browsing activity with clear privacy boundaries.',
    status: 'Available',
    icon: EyeOff,
  },
  {
    id: 'download-management',
    title: 'Download Management',
    description:
      'Built-in Android download tracking and file management included directly in VEYRA Browser v1.0.0.',
    status: 'Available',
    icon: FolderDown,
  },
  {
    id: 'ai-assisted-browsing',
    title: 'AI-Assisted Browsing',
    description:
      'Early on-device AI integration backed by the published veyra-ai-gemma4-e2b-v1 release asset.',
    status: 'Beta',
    icon: Sparkles,
  },
  {
    id: 'privacy-content-blocking',
    title: 'Privacy & Content Blocking',
    description:
      'Expanded content-blocking controls and per-site permission refinement currently under active work.',
    status: 'In Development',
    icon: ShieldBan,
  },
  {
    id: 'passkey-webauthn',
    title: 'Passkey & WebAuthn Support',
    description:
      'Planned passwordless sign-in through supported GeckoView and Android Credential Manager APIs.',
    status: 'Planned',
    icon: KeyRound,
  },
];

const WHY_VEYRA_BENEFITS: BenefitItem[] = [
  {
    index: '01',
    title: 'Modern browsing experience',
    description:
      'Built on Mozilla GeckoView with a focused Android layout, multi-tab management, and smooth navigation tailored for everyday use.',
    icon: Compass,
  },
  {
    index: '02',
    title: 'Privacy-focused design',
    description:
      'Ghost Mode private sessions, contextual permission prompts, and honest disclosure about what browser privacy can and cannot protect.',
    icon: ShieldCheck,
  },
  {
    index: '03',
    title: 'Integrated VEYRA Search',
    description:
      'Seamless search and URL entry right from the unified address bar so you can reach answers and websites without extra friction.',
    icon: Search,
  },
  {
    index: '04',
    title: 'AI-assisted browsing capabilities',
    description:
      'Exploring smarter on-device assistance built around the published veyra-ai-gemma4-e2b-v1 model release while keeping user control first.',
    status: 'Beta',
    icon: Sparkles,
  },
  {
    index: '05',
    title: 'Continuous development and improvements',
    description:
      'Public roadmap tracking, transparent release notes, and real tester feedback through the Closed Beta 2027 program.',
    icon: RefreshCw,
  },
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  const handleCustomRouteClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    route: PageRoute,
  ) => {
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
    onNavigate(route);
  };

  return (
    <div className="relative">
      {/* 1. Main Hero Section */}
      <section className="relative overflow-hidden veyra-grid-bg border-b border-white/[0.06]">
        {/* Ambient radial depth */}
        <div
          aria-hidden="true"
          className="veyra-ambient-orb pointer-events-none absolute -top-28 right-0 w-[520px] h-[520px] rounded-full bg-[#0099FF]/12 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-[420px] h-[420px] rounded-full bg-[#8B5CF6]/10 blur-[120px]"
        />

        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-2.5">
                <p className="font-mono text-[11px] sm:text-xs font-medium tracking-[0.16em] uppercase text-[#38E8FF]">
                  A PRODUCT BY AURA COMMUNITY ACT
                </p>
                <p className="font-display text-lg sm:text-xl font-semibold text-white/90 tracking-tight">
                  {BRAND_CONFIG.name}
                </p>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-bold text-white tracking-[-0.03em] leading-[1.05] text-balance">
                Browse Beyond{' '}
                <span className="bg-gradient-to-r from-[#38E8FF] via-[#60A5FA] to-[#8B5CF6] bg-clip-text text-transparent">
                  Limits.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#C8CCE0] leading-relaxed max-w-xl">
                Experience a smarter, faster, and more private way to browse the web with VEYRA
                Browser.
              </p>

              {/* Primary & Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <RouteLink
                  to="closed-beta"
                  onNavigate={onNavigate}
                  className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#0077E6] via-[#0099FF] to-[#38E8FF] text-[#05070E] font-semibold text-sm sm:text-base shadow-[0_0_28px_rgba(56,232,255,0.26)] hover:shadow-[0_0_38px_rgba(56,232,255,0.4)] hover:brightness-105 hover:-translate-y-0.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080910]"
                >
                  <span>Join Closed Beta</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </RouteLink>

                <RouteLink
                  to="features"
                  onNavigate={onNavigate}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#10121D] hover:bg-[#171B2C] border border-white/14 hover:border-[#38E8FF]/45 text-white font-semibold text-sm sm:text-base transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080910]"
                >
                  <span>Explore Features</span>
                </RouteLink>
              </div>

              {/* Google Play Coming Soon Badge */}
              <div className="pt-3 border-t border-white/[0.08] max-w-md">
                <GooglePlayBadge align="start" showNote />
              </div>
            </div>

            {/* Hero Visual */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-xl lg:max-w-none">
                {/* Soft radial backplate matching obsidian ground */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-[#38E8FF]/12 via-transparent to-[#8B5CF6]/14 blur-2xl"
                />
                {heroImageFailed ? (
                  <div className="relative aspect-[4/3] w-full rounded-3xl border border-white/10 bg-gradient-to-br from-[#101322] via-[#0B0E1A] to-[#080910] flex flex-col items-center justify-center p-8 text-center">
                    <Compass className="w-12 h-12 text-[#38E8FF] mb-4" aria-hidden="true" />
                    <p className="font-display text-2xl font-bold text-white tracking-tight">
                      {BRAND_CONFIG.name}
                    </p>
                    <p className="mt-2 text-sm text-[#A5A9BC] max-w-xs">
                      Fast, smart, and private Android browsing powered by Mozilla GeckoView.
                    </p>
                  </div>
                ) : (
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-white/[0.1] bg-[#080910] shadow-[0_24px_80px_-24px_rgba(0,0,0,0.8)]">
                    <img
                      src={heroBrowserImg}
                      alt="VEYRA Browser running on a sleek matte-black Android smartphone"
                      width={1200}
                      height={900}
                      decoding="async"
                      onError={() => setHeroImageFailed(true)}
                      className="h-full w-full object-cover object-center"
                    />
                    {/* Subtle edge blend into obsidian surface */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080910]/45 via-transparent to-transparent"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Official Closed Beta 2027 Announcement */}
      <section
        id="closed-beta-2027"
        aria-labelledby="closed-beta-2027-heading"
        className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-20 pb-10"
      >
        <div className="relative overflow-hidden veyra-glass-card rounded-3xl p-7 sm:p-10 lg:p-12 border border-[#38E8FF]/22">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-24 w-80 h-80 rounded-full bg-[#38E8FF]/10 blur-[100px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-24 w-80 h-80 rounded-full bg-[#8B5CF6]/12 blur-[100px]"
          />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Announcement Copy & Schedule */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">
                <p className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-[0.14em] uppercase text-[#38E8FF]">
                  <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Official Announcement · {CLOSED_BETA_2027_SCHEDULE.timezone}</span>
                </p>

                <h2
                  id="closed-beta-2027-heading"
                  className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance"
                >
                  {CLOSED_BETA_2027_SCHEDULE.title}
                </h2>
              </div>

              <div className="space-y-3 text-sm sm:text-base text-[#C8CCE0] leading-relaxed max-w-2xl">
                <p className="text-white font-medium">
                  We&apos;re excited to announce the VEYRA Browser Closed Beta Testing Program!
                </p>
                <p>
                  Join the AURA COMMUNITY ACT community and help us make VEYRA Browser faster,
                  smarter, and better. Limited tester slots available. Apply now!
                </p>
              </div>

              {/* Dates Grid (unboxed hairline dividers) */}
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5 border-t border-white/[0.1]">
                <div className="space-y-1">
                  <dt className="text-xs font-mono uppercase tracking-[0.08em] text-[#A5A9BC]">
                    Registration Opens
                  </dt>
                  <dd className="font-display text-lg font-semibold text-white tabular-nums">
                    {CLOSED_BETA_2027_SCHEDULE.registrationOpensLabel}
                  </dd>
                </div>

                <div className="space-y-1">
                  <dt className="text-xs font-mono uppercase tracking-[0.08em] text-[#A5A9BC]">
                    Beta Testing Starts
                  </dt>
                  <dd className="font-display text-lg font-semibold text-white tabular-nums">
                    {CLOSED_BETA_2027_SCHEDULE.testingStartsLabel}
                  </dd>
                </div>

                <div className="space-y-1">
                  <dt className="text-xs font-mono uppercase tracking-[0.08em] text-[#A5A9BC]">
                    Beta Testing Ends
                  </dt>
                  <dd className="font-display text-lg font-semibold text-white tabular-nums">
                    {CLOSED_BETA_2027_SCHEDULE.testingEndsLabel}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Countdown & Apply CTA */}
            <div className="lg:col-span-5 flex flex-col gap-6 lg:pt-2">
              <ClosedBetaCountdown />

              <div className="space-y-3">
                <RouteLink
                  to="closed-beta"
                  onNavigate={onNavigate}
                  className="group w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#0077E6] via-[#0099FF] to-[#38E8FF] text-[#05070E] font-semibold text-sm sm:text-base shadow-[0_0_24px_rgba(56,232,255,0.22)] hover:shadow-[0_0_34px_rgba(56,232,255,0.36)] hover:brightness-105 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080910]"
                >
                  <span>Apply for Closed Beta</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </RouteLink>
                <p className="text-xs text-[#A5A9BC] leading-relaxed">
                  Applications are reviewed manually for Google Play Closed Testing. Submitting does
                  not guarantee immediate access.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Explore Every Website Page (8 Cards) */}
      <section aria-labelledby="explore-pages-heading" className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
        <div className="max-w-2xl space-y-3 mb-10">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#38E8FF]">
            Website Directory
          </p>
          <h2
            id="explore-pages-heading"
            className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance"
          >
            Explore VEYRA Browser
          </h2>
          <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
            Direct access to every public page covering product capabilities, privacy policies,
            architecture, release status, and community support.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SITE_OVERVIEW_CARDS.map((card) => {
            const Icon = card.icon;
            const inner = (
              <>
                <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.09] flex items-center justify-center text-[#38E8FF] group-hover:border-[#38E8FF]/40 group-hover:bg-[#38E8FF]/10 transition-colors">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="mt-5 flex-1 space-y-2">
                  <h3 className="font-display text-lg font-semibold text-white group-hover:text-[#38E8FF] transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-sm text-[#A5A9BC] leading-relaxed">{card.description}</p>
                </div>
                <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#D6DAE8] group-hover:text-[#38E8FF] transition-colors">
                  <span>View Details</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </>
            );

            const cardClassName =
              'group veyra-glass-card rounded-2xl p-6 flex flex-col h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080910]';

            if (card.customHref) {
              return (
                <a
                  key={card.id}
                  href={card.customHref}
                  onClick={(e) => handleCustomRouteClick(e, card.route)}
                  className={cardClassName}
                >
                  {inner}
                </a>
              );
            }

            return (
              <RouteLink
                key={card.id}
                to={card.route}
                onNavigate={onNavigate}
                className={cardClassName}
              >
                {inner}
              </RouteLink>
            );
          })}
        </div>
      </section>

      {/* 4. Features Preview */}
      <section
        aria-labelledby="features-preview-heading"
        className="border-t border-white/[0.07] bg-[#0A0C16]/65"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-12">
            <div className="max-w-2xl space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#38E8FF]">
                Capabilities &amp; Status
              </p>
              <h2
                id="features-preview-heading"
                className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance"
              >
                Features Preview
              </h2>
              <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
                Verified capabilities labeled honestly across what is shipped in v1.0.0, active in
                beta development, in progress, or planned on our roadmap.
              </p>
            </div>

            <RouteLink
              to="features"
              onNavigate={onNavigate}
              className="group shrink-0 inline-flex items-center gap-2 text-sm font-semibold text-[#38E8FF] hover:text-white transition-colors"
            >
              <span>Explore All Features</span>
              <ArrowRight
                className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </RouteLink>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURE_PREVIEW_ITEMS.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.id}
                  className="veyra-glass-card rounded-2xl p-6 flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Icon className="w-5 h-5 text-[#38E8FF] shrink-0" aria-hidden="true" />
                    <StatusText status={feature.status} />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-display text-base font-semibold text-white">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-[#A5A9BC] leading-relaxed">{feature.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Why Choose VEYRA? */}
      <section aria-labelledby="why-veyra-heading" className="border-t border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#38E8FF]">
                Built With Purpose
              </p>
              <h2
                id="why-veyra-heading"
                className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance"
              >
                Why Choose VEYRA?
              </h2>
              <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
                Focused on honest engineering, transparent privacy boundaries, and steady real-world
                testing with our Android community.
              </p>
              <div className="pt-2">
                <RouteLink
                  to="technology"
                  onNavigate={onNavigate}
                  className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#38E8FF] hover:text-white transition-colors"
                >
                  <span>Explore architecture</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </RouteLink>
              </div>
            </div>

            <div className="lg:col-span-8 divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {WHY_VEYRA_BENEFITS.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <div
                    key={benefit.index}
                    className="py-6 sm:py-7 grid grid-cols-1 sm:grid-cols-12 gap-4 items-start"
                  >
                    <div className="sm:col-span-2 flex items-center gap-3">
                      <span className="font-mono text-xs text-[#A5A9BC] tabular-nums">
                        {benefit.index}
                      </span>
                      <Icon className="w-4 h-4 text-[#38E8FF]" aria-hidden="true" />
                    </div>
                    <div className="sm:col-span-10 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h3 className="font-display text-lg font-semibold text-white">
                          {benefit.title}
                        </h3>
                        {benefit.status && <StatusText status={benefit.status} />}
                      </div>
                      <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
                        {benefit.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Latest Updates */}
      <section
        aria-labelledby="latest-updates-heading"
        className="border-t border-white/[0.07] bg-[#0A0C16]/65"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-12">
            <div className="max-w-2xl space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#38E8FF]">
                Public Announcements
              </p>
              <h2
                id="latest-updates-heading"
                className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance"
              >
                Latest Updates
              </h2>
              <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
                Verified announcements and public release milestones from VEYRA Browser.
              </p>
            </div>

            <RouteLink
              to="roadmap"
              onNavigate={onNavigate}
              className="group shrink-0 inline-flex items-center gap-2 text-sm font-semibold text-[#38E8FF] hover:text-white transition-colors"
            >
              <span>View Roadmap</span>
              <ArrowRight
                className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </RouteLink>
          </div>

          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {LATEST_UPDATES.map((entry) => (
              <article
                key={entry.id}
                className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start"
              >
                <div className="md:col-span-3 space-y-1">
                  <p className="font-mono text-xs text-[#A5A9BC] tabular-nums">{entry.dateLabel}</p>
                  <p className="text-xs text-[#D6DAE8]">
                    {entry.category} · <StatusText status={entry.status} />
                  </p>
                </div>

                <div className="md:col-span-6 space-y-2">
                  <h3 className="font-display text-lg sm:text-xl font-semibold text-white">
                    {entry.title}
                  </h3>
                  <p className="text-sm text-[#A5A9BC] leading-relaxed">{entry.summary}</p>
                </div>

                <div className="md:col-span-3 md:text-right pt-1">
                  {entry.route ? (
                    <RouteLink
                      to={entry.route}
                      onNavigate={onNavigate}
                      className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#38E8FF] hover:text-white transition-colors"
                    >
                      <span>{entry.ctaLabel}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </RouteLink>
                  ) : entry.href ? (
                    <a
                      href={entry.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#38E8FF] hover:text-white transition-colors"
                    >
                      <span>{entry.ctaLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. About AURA COMMUNITY ACT */}
      <section aria-labelledby="about-publisher-heading" className="border-t border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#38E8FF]">
                Publisher · {BRAND_CONFIG.developer}
              </p>
              <h2
                id="about-publisher-heading"
                className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance"
              >
                About {BRAND_CONFIG.developer}
              </h2>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <p className="text-base sm:text-lg text-[#C8CCE0] leading-relaxed">
                {BRAND_CONFIG.developer} builds practical, privacy-conscious digital products with
                clear documentation and community-driven testing.{' '}
                <span className="text-white font-medium">{BRAND_CONFIG.name}</span> is our flagship
                Android browser created to make everyday web browsing faster, smarter, and more
                private.
              </p>

              <p className="font-mono text-xs text-[#A5A9BC]">
                Publisher: {BRAND_CONFIG.developer} · Product: {BRAND_CONFIG.name}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <a
                  href="https://auracommunityact.me/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#10121D] hover:bg-[#171B2C] border border-white/14 hover:border-[#38E8FF]/45 text-white font-medium text-sm transition-colors"
                >
                  <span>Visit auracommunityact.me</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#38E8FF]" aria-hidden="true" />
                </a>

                <RouteLink
                  to="about"
                  onNavigate={onNavigate}
                  className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#38E8FF] hover:text-white transition-colors"
                >
                  <span>Learn more about VEYRA</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </RouteLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Support VEYRA Development (preserved existing section) */}
      <SponsorSection />
    </div>
  );
};
