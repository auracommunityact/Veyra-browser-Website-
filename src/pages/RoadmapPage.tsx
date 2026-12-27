import React from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  ArrowRight,
  Info,
} from 'lucide-react';
import {
  REPOSITORY_CONFIG,
  ROADMAP_PHASES,
  type PageRoute,
} from '../config/veyraConfig';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';
import { StatusText } from '../components/StatusText';
import { GitHubIcon } from '../components/GitHubIcon';

interface RoadmapPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const RoadmapPage: React.FC<RoadmapPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div className="max-w-3xl space-y-3">
          <Breadcrumbs currentLabel="Roadmap" onNavigate={onNavigate} />
          <p className="text-xs font-mono text-[#38E8FF]">
            Synchronized with ROADMAP.md · Branch: {REPOSITORY_CONFIG.branch}
          </p>
          <h1
            className="font-display font-bold tracking-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)', textWrap: 'balance' }}
          >
            Development Roadmap
          </h1>
          <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
            Follow verified milestones completed across Phase 0 and the{' '}
            <span className="font-mono text-white">v1.0.0</span> release, active Google Play
            Closed Beta testing, and planned future Android browser updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href={REPOSITORY_CONFIG.links.roadmap}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-[#161B22] hover:bg-[#21262D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors whitespace-nowrap"
          >
            <GitHubIcon className="w-4 h-4 shrink-0" />
            <span>Open ROADMAP.md</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
          </a>
          <a
            href={REPOSITORY_CONFIG.links.changelog}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-medium text-[#A5A9BC] hover:text-white bg-[#10121D] border border-white/12 transition-colors whitespace-nowrap"
          >
            <span>CHANGELOG.md</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </div>

      {/* Status Legend */}
      <div className="rounded-2xl bg-[#10121D]/85 border border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs sm:text-sm text-[#A5A9BC]">
        <div className="flex items-start gap-3">
          <Info className="w-4 h-4 text-[#38E8FF] shrink-0 mt-0.5" />
          <p>
            Status labels match verified release evidence:{' '}
            <span className="text-[#38E8FF] font-mono">Implemented</span> /{' '}
            <span className="text-[#38E8FF] font-mono">Available</span> items are verified in{' '}
            <span className="font-mono text-white">v1.0.0</span> or the official repository;{' '}
            <span className="text-[#60A5FA] font-mono">In Development</span> marks active Closed
            Beta and ongoing engineering; <span className="text-[#C4B5FD] font-mono">Planned</span>{' '}
            marks upcoming work.
          </p>
        </div>
      </div>

      {/* Five Roadmap Phases */}
      <div className="space-y-6">
        {ROADMAP_PHASES.map((phase) => {
          const completedCount = phase.tasks.filter((t) => t.status === 'Implemented').length;
          return (
            <section
              key={phase.id}
              aria-labelledby={`roadmap-${phase.id}`}
              className="veyra-glass-card rounded-3xl p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-white/[0.08]">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="text-xs font-mono text-[#38E8FF]">{phase.phaseNumber}</span>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <StatusText status={phase.status} />
                  </div>
                  <h2
                    id={`roadmap-${phase.id}`}
                    className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight"
                  >
                    {phase.phaseNumber}: {phase.title}
                  </h2>
                  <p className="text-sm text-[#A5A9BC] leading-relaxed">{phase.summary}</p>
                </div>

                <div className="text-xs font-mono text-[#A5A9BC] tabular-nums shrink-0">
                  {completedCount} / {phase.tasks.length} completed
                </div>
              </div>

              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {phase.tasks.map((task) => {
                  const isDone = task.status === 'Implemented';
                  return (
                    <li
                      key={task.label}
                      className="rounded-xl bg-[#080910] border border-white/[0.07] p-4 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        {isDone ? (
                          <CheckCircle2
                            aria-hidden="true"
                            className="w-4 h-4 text-[#38E8FF] shrink-0 mt-0.5"
                          />
                        ) : (
                          <Circle
                            aria-hidden="true"
                            className="w-4 h-4 text-white/25 shrink-0 mt-0.5"
                          />
                        )}
                        <span
                          className={`text-sm leading-snug ${
                            isDone ? 'text-white font-medium' : 'text-[#D6DAE8]'
                          }`}
                        >
                          {task.label}
                        </span>
                      </div>
                      <StatusText status={task.status} className="shrink-0 mt-0.5" />
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      {/* Bottom CTA */}
      <div className="pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-[#A5A9BC]">
          Want to check current Android release readiness or inspect the source repository?
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <RouteLink
            to="download"
            onNavigate={onNavigate}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors whitespace-nowrap"
          >
            <span>Release Status</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#38E8FF]" />
          </RouteLink>
          <a
            href={REPOSITORY_CONFIG.links.repository}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-[#161B22] hover:bg-[#21262D] border border-white/15 transition-colors whitespace-nowrap"
          >
            <GitHubIcon className="w-4 h-4 shrink-0" />
            <span>View on GitHub</span>
          </a>
        </div>
      </div>
    </div>
  );
};
