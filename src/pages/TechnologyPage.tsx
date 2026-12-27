import React from 'react';
import {
  Code2,
  Layout,
  Palette,
  Globe,
  Workflow,
  Database,
  Sliders,
  KeyRound,
  GitBranch,
  ExternalLink,
  ArrowRight,
  Layers,
} from 'lucide-react';
import {
  REPOSITORY_CONFIG,
  TECHNOLOGY_STACK,
  type PageRoute,
  type TechnologyItem,
} from '../config/veyraConfig';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';
import { StatusText } from '../components/StatusText';
import { GitHubIcon } from '../components/GitHubIcon';

interface TechnologyPageProps {
  onNavigate: (page: PageRoute) => void;
}

function renderTechIcon(iconName: TechnologyItem['iconName']) {
  const cls = 'w-5 h-5 text-[#38E8FF]';
  switch (iconName) {
    case 'code':
      return <Code2 className={cls} />;
    case 'layout':
      return <Layout className={cls} />;
    case 'palette':
      return <Palette className={cls} />;
    case 'globe':
      return <Globe className={cls} />;
    case 'workflow':
      return <Workflow className={cls} />;
    case 'database':
      return <Database className={cls} />;
    case 'sliders':
      return <Sliders className={cls} />;
    case 'key':
      return <KeyRound className={cls} />;
    case 'git-branch':
      return <GitBranch className={cls} />;
  }
}

const ARCHITECTURE_LAYERS = [
  {
    index: '01',
    layer: 'Presentation',
    description:
      'Jetpack Compose screens, Material 3 components, navigation, and immutable UI state decoupled from browser-engine internals.',
  },
  {
    index: '02',
    layer: 'Domain',
    description:
      'Focused browser actions and use cases including opening URLs, managing tabs, bookmarking pages, and enqueueing downloads.',
  },
  {
    index: '03',
    layer: 'Browser Engine',
    description:
      'Mozilla GeckoView runtime and session lifecycle management, navigation delegates, permission delegates, and isolated private sessions.',
  },
  {
    index: '04',
    layer: 'Data',
    description:
      'Repositories backed by Android Room for structured browsing records and Android DataStore for non-sensitive preferences.',
  },
  {
    index: '05',
    layer: 'Platform',
    description:
      'Android notifications, background-aware download handling, Package Installer APK hand-off, Credential Manager, and intent validation.',
  },
];

export const TechnologyPage: React.FC<TechnologyPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-14">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div className="max-w-3xl space-y-3">
          <Breadcrumbs currentLabel="Technology" onNavigate={onNavigate} />
          <p className="text-xs font-mono text-[#38E8FF]">
            Android Architecture · GeckoView &amp; Engineering Direction
          </p>
          <h1
            className="font-display font-bold tracking-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)', textWrap: 'balance' }}
          >
            Android Technology Stack
          </h1>
          <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
            Mozilla GeckoView powers the published <span className="font-mono text-white">v1.0.0</span>{' '}
            Android browser release, paired with automated GitHub Actions workflows. Remaining
            components reflect the modular Android architecture direction documented in{' '}
            <span className="font-mono text-white">docs/ARCHITECTURE.md</span>.
          </p>
        </div>

        <a
          href={`${REPOSITORY_CONFIG.links.repository}/blob/main/docs/ARCHITECTURE.md`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-[#161B22] hover:bg-[#21262D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors whitespace-nowrap shrink-0"
        >
          <GitHubIcon className="w-4 h-4 shrink-0" />
          <span>Read ARCHITECTURE.md</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
        </a>
      </div>

      {/* Technology Stack Grid */}
      <section aria-label="Technology Stack" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {TECHNOLOGY_STACK.map((tech) => (
          <article
            key={tech.id}
            className="veyra-glass-card rounded-2xl p-6 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#00B4FF]/10 border border-[#38E8FF]/25 flex items-center justify-center shrink-0">
                  {renderTechIcon(tech.iconName)}
                </div>
                <StatusText status={tech.status} prefix={tech.area} />
              </div>
              <h2 className="mt-5 font-display text-lg font-semibold text-white tracking-tight">
                {tech.name}
              </h2>
              <p className="mt-2 text-sm text-[#A5A9BC] leading-relaxed">{tech.role}</p>
            </div>
          </article>
        ))}
      </section>

      {/* Proposed Layered Architecture */}
      <section aria-label="Proposed Layered Architecture" className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#38E8FF]">
            <Layers className="w-4 h-4 shrink-0" />
            <span>Proposed Boundaries · docs/ARCHITECTURE.md</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Modular Five-Layer Design
          </h2>
          <p className="text-sm text-[#A5A9BC] leading-relaxed">
            Keeping Compose UI separated from GeckoView internals, persistence, and platform
            services ensures predictable lifecycle cleanup and safer permission handling.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {ARCHITECTURE_LAYERS.map((item) => (
            <div
              key={item.layer}
              className="rounded-2xl bg-[#10121D]/85 border border-white/[0.09] p-5 space-y-2.5"
            >
              <p className="text-xs font-mono text-[#38E8FF] tabular-nums">{item.index}</p>
              <h3 className="font-display text-base font-semibold text-white">{item.layer}</h3>
              <p className="text-xs text-[#A5A9BC] leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Navigation */}
      <div className="pt-8 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Follow how each layer ships across phases
          </h2>
          <p className="text-sm text-[#A5A9BC] mt-1">
            Inspect Phases 0 through 4 synchronized directly with ROADMAP.md.
          </p>
        </div>
        <RouteLink
          to="roadmap"
          onNavigate={onNavigate}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors whitespace-nowrap shrink-0"
        >
          <span>View Development Roadmap</span>
          <ArrowRight className="w-4 h-4 text-[#38E8FF]" />
        </RouteLink>
      </div>
    </div>
  );
};
