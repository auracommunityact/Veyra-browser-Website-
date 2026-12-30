import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ClipboardCopy,
  ExternalLink,
  FileText,
  FileWarning,
  Link2,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  OFFICIAL_DOCS,
  OFFICIAL_DOCS_ORDER,
  extractHeadings,
  resolveDocRouteFromHref,
  sanitizeLinkHref,
  slugifyHeading,
  type DocHeading,
  type DocRoute,
} from '../config/docsConfig';
import type { PageRoute } from '../config/veyraConfig';
import { withAppBasePath } from '../config/seoConfig';
import { fetchOfficialDocument, type DocFetchResult } from '../services/githubDocs';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';

interface DocumentationPageProps {
  docRoute: DocRoute;
  onNavigate: (page: PageRoute) => void;
}

const DOC_ICONS: Record<DocRoute, LucideIcon> = {
  documentation: BookOpen,
  'privacy-policy': ShieldCheck,
  'terms-of-service': Scale,
};

function extractPlainTextFromReactNode(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractPlainTextFromReactNode).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractPlainTextFromReactNode(node.props.children);
  }
  return '';
}

interface SearchMatch {
  id: string;
  heading: string;
  snippet: string;
}

/**
 * Computes heading + body snippet matches for in-document search across the active Markdown.
 */
function searchDocumentSections(
  markdown: string,
  headings: DocHeading[],
  rawQuery: string
): SearchMatch[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];

  const matches: SearchMatch[] = [];
  const lines = markdown.split(/\r?\n/);

  let currentHeading: DocHeading = {
    id: headings[0]?.id || '',
    text: 'Overview',
    level: 2,
  };
  let usedHeadingIds = new Map<string, number>();
  let fenceMarker: string | null = null;
  const matchedIds = new Set<string>();

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      fenceMarker = !fenceMarker ? marker : fenceMarker === marker ? null : fenceMarker;
      continue;
    }

    if (!fenceMarker) {
      const headingMatch = line.match(/^(#{2,4})\s+(.+?)\s*$/);
      if (headingMatch) {
        const cleanText = headingMatch[2]
          .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
          .replace(/[`*_~]/g, '')
          .trim();
        const base = slugifyHeading(cleanText) || 'section';
        const prev = usedHeadingIds.get(base) ?? 0;
        usedHeadingIds.set(base, prev + 1);
        const id = prev === 0 ? base : `${base}-${prev}`;
        currentHeading = {
          id,
          text: cleanText,
          level: headingMatch[1].length as 2 | 3 | 4,
        };
        if (cleanText.toLowerCase().includes(query) && !matchedIds.has(id)) {
          matchedIds.add(id);
          matches.push({ id, heading: cleanText, snippet: 'Section heading match' });
        }
        continue;
      }
    }

    if (currentHeading.id && !matchedIds.has(currentHeading.id)) {
      const lowerLine = line.toLowerCase();
      const idx = lowerLine.indexOf(query);
      if (idx !== -1) {
        const plain = line.replace(/[#|`*_~>[\]]/g, '').trim();
        const start = Math.max(0, idx - 32);
        const end = Math.min(plain.length, start + 110);
        const snippet =
          (start > 0 ? '…' : '') + plain.slice(start, end) + (end < plain.length ? '…' : '');
        matchedIds.add(currentHeading.id);
        matches.push({ id: currentHeading.id, heading: currentHeading.text, snippet });
      }
    }
  }

  return matches.slice(0, 25);
}

const CodeBlockWithCopy: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = extractPlainTextFromReactNode(children).replace(/\n$/, '');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="group relative my-5 rounded-xl bg-[#070911] border border-white/[0.1] overflow-hidden">
      <button
        type="button"
        onClick={() => void handleCopy()}
        aria-label="Copy code block"
        className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#121626]/95 border border-white/12 text-[11px] font-mono text-[#A5A9BC] hover:text-white hover:border-[#38E8FF]/45 transition-colors cursor-pointer"
      >
        {copied ? (
          <>
            <Check className="w-3 h-3 text-[#38E8FF]" aria-hidden="true" />
            <span className="text-[#38E8FF]">Copied</span>
          </>
        ) : (
          <>
            <ClipboardCopy className="w-3 h-3" aria-hidden="true" />
            <span>Copy</span>
          </>
        )}
      </button>
      <pre className="overflow-x-auto p-4 pr-20 text-[13px] leading-relaxed font-mono text-[#D6DAE8]">
        {children}
      </pre>
    </div>
  );
};

export const DocumentationPage: React.FC<DocumentationPageProps> = ({ docRoute, onNavigate }) => {
  const docConfig = OFFICIAL_DOCS[docRoute];
  const articleRef = useRef<HTMLElement | null>(null);

  const [state, setState] = useState<{
    loading: boolean;
    result: DocFetchResult | null;
  }>({ loading: true, result: null });
  const [refreshing, setRefreshing] = useState(false);

  const [activeHeadingId, setActiveHeadingId] = useState('');
  const [copiedAnchorId, setCopiedAnchorId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  const loadDocument = useCallback(
    async (bypassCache = false) => {
      if (bypassCache) {
        setRefreshing(true);
      } else {
        setState({ loading: true, result: null });
      }
      const res = await fetchOfficialDocument(docRoute, { bypassCache });
      setState({ loading: false, result: res });
      setRefreshing(false);
    },
    [docRoute]
  );

  useEffect(() => {
    setSearchQuery('');
    setMobileTocOpen(false);
    setActiveHeadingId('');
    setProgressPct(0);
    let cancelled = false;

    const run = async () => {
      setState({ loading: true, result: null });
      const res = await fetchOfficialDocument(docRoute);
      if (!cancelled) {
        setState({ loading: false, result: res });
      }
    };
    void run();

    return () => {
      cancelled = true;
    };
  }, [docRoute]);

  const markdown = state.result?.status === 'success' ? state.result.markdown : '';
  const headings = useMemo(() => (markdown ? extractHeadings(markdown) : []), [markdown]);
  const tocHeadings = useMemo(() => headings.filter((h) => h.level <= 3), [headings]);
  const searchMatches = useMemo(
    () => (markdown && searchQuery.trim() ? searchDocumentSections(markdown, headings, searchQuery) : []),
    [markdown, headings, searchQuery]
  );

  // Reading progress indicator
  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      const el = articleRef.current;
      if (!el) {
        setProgressPct(0);
        return;
      }
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight * 0.65);
      const passed = Math.max(0, -rect.top + 120);
      const ratio = Math.min(1, Math.max(0, passed / scrollable));
      setProgressPct(ratio * 100);
    };

    const onScroll = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [markdown]);

  // Scroll to hash anchor after document loads
  useEffect(() => {
    if (!markdown || !window.location.hash) return;
    const targetId = decodeURIComponent(window.location.hash.slice(1));
    if (!targetId) return;
    const timer = window.setTimeout(() => {
      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveHeadingId(targetId);
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [markdown, docRoute]);

  // Highlight active heading in TOC
  useEffect(() => {
    if (tocHeadings.length === 0) return;
    const elements = tocHeadings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          setActiveHeadingId(visible[0].target.id);
        }
      },
      { rootMargin: '-88px 0px -70% 0px', threshold: [0, 1] }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [tocHeadings]);

  const jumpToHeading = useCallback((id: string) => {
    setMobileTocOpen(false);
    setActiveHeadingId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (window.location.hash !== `#${id}`) {
        window.history.replaceState(null, '', `${withAppBasePath(docConfig.path)}#${id}`);
      }
    }
  }, [docConfig.path]);

  const copyHeadingAnchor = useCallback(
    async (id: string) => {
      const browserDocPath = withAppBasePath(docConfig.path);
      const url = `${window.location.origin}${browserDocPath}#${id}`;
      window.history.replaceState(null, '', `${browserDocPath}#${id}`);
      try {
        await navigator.clipboard.writeText(url);
        setCopiedAnchorId(id);
        window.setTimeout(() => setCopiedAnchorId(null), 1800);
      } catch {
        setCopiedAnchorId(null);
      }
    },
    [docConfig.path]
  );

  // Per-render heading ID allocator matching extractHeadings deterministically
  const markdownComponents = useMemo<Components>(() => {
    const usedCounts = new Map<string, number>();

    const allocateHeadingId = (children: React.ReactNode): string => {
      const text = extractPlainTextFromReactNode(children).trim();
      const baseSlug = slugifyHeading(text) || 'section';
      const prev = usedCounts.get(baseSlug) ?? 0;
      usedCounts.set(baseSlug, prev + 1);
      return prev === 0 ? baseSlug : `${baseSlug}-${prev}`;
    };

    const renderHeadingWithAnchor = (
      Tag: 'h2' | 'h3' | 'h4',
      className: string,
      children: React.ReactNode
    ) => {
      const id = allocateHeadingId(children);
      const isCopied = copiedAnchorId === id;
      return (
        <Tag id={id} className={`group scroll-mt-24 ${className}`}>
          <span>{children}</span>
          <a
            href={`#${id}`}
            onClick={(e) => {
              e.preventDefault();
              void copyHeadingAnchor(id);
            }}
            aria-label={`Copy link to ${extractPlainTextFromReactNode(children)}`}
            title="Copy section link"
            className="ml-2 inline-flex align-middle items-center text-[#6B718A] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[#38E8FF] transition-opacity"
          >
            {isCopied ? (
              <Check className="w-4 h-4 text-[#38E8FF]" aria-hidden="true" />
            ) : (
              <Link2 className="w-4 h-4" aria-hidden="true" />
            )}
          </a>
        </Tag>
      );
    };

    return {
      h1: ({ children }) => (
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-2 mb-5 pb-4 border-b border-white/[0.1]">
          {children}
        </h2>
      ),
      h2: ({ children }) =>
        renderHeadingWithAnchor(
          'h2',
          'font-display text-xl sm:text-2xl font-bold text-white tracking-tight mt-11 mb-4 pb-2.5 border-b border-white/[0.08]',
          children
        ),
      h3: ({ children }) =>
        renderHeadingWithAnchor(
          'h3',
          'font-display text-lg sm:text-xl font-semibold text-white mt-8 mb-3',
          children
        ),
      h4: ({ children }) =>
        renderHeadingWithAnchor(
          'h4',
          'font-display text-base font-semibold text-[#D6DAE8] mt-6 mb-2',
          children
        ),
      p: ({ children }) => (
        <p className="text-[15px] text-[#C8CCE0] leading-[1.75] my-4">{children}</p>
      ),
      ul: ({ children }) => (
        <ul className="my-4 pl-5 space-y-2 list-disc marker:text-[#38E8FF]/70 text-[15px] text-[#C8CCE0] leading-relaxed">
          {children}
        </ul>
      ),
      ol: ({ children }) => (
        <ol className="my-4 pl-5 space-y-2 list-decimal marker:text-[#38E8FF] text-[15px] text-[#C8CCE0] leading-relaxed">
          {children}
        </ol>
      ),
      li: ({ children }) => <li className="pl-1">{children}</li>,
      blockquote: ({ children }) => (
        <blockquote className="my-5 rounded-r-xl bg-[#0D1120] border border-white/[0.08] border-l-2 border-l-[#38E8FF] px-5 py-3.5 text-sm text-[#D6DAE8] [&_p]:my-2">
          {children}
        </blockquote>
      ),
      hr: () => <hr className="my-9 border-white/[0.08]" />,
      strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
      em: ({ children }) => <em className="italic text-[#E2E6F3]">{children}</em>,
      code: ({ className, children }) => {
        const isBlock = Boolean(className && className.includes('language-'));
        if (isBlock) {
          return <code className={className}>{children}</code>;
        }
        return (
          <code className="px-1.5 py-0.5 rounded-md bg-white/[0.07] border border-white/[0.08] font-mono text-[13px] text-[#38E8FF] break-words">
            {children}
          </code>
        );
      },
      pre: ({ children }) => <CodeBlockWithCopy>{children}</CodeBlockWithCopy>,
      table: ({ children }) => (
        <div className="my-6 overflow-x-auto rounded-xl border border-white/[0.1] bg-[#0B0E1A]">
          <table className="w-full text-left border-collapse text-sm">{children}</table>
        </div>
      ),
      thead: ({ children }) => (
        <thead className="bg-[#111526] border-b border-white/[0.1] text-xs font-mono uppercase tracking-[0.06em] text-[#D6DAE8]">
          {children}
        </thead>
      ),
      tbody: ({ children }) => <tbody className="divide-y divide-white/[0.07]">{children}</tbody>,
      tr: ({ children }) => <tr className="hover:bg-white/[0.025] transition-colors">{children}</tr>,
      th: ({ children }) => <th className="px-4 py-3 font-semibold whitespace-nowrap">{children}</th>,
      td: ({ children }) => (
        <td className="px-4 py-3 text-[#C8CCE0] align-top leading-relaxed">{children}</td>
      ),
      a: ({ href, children }) => {
        const internalDoc = resolveDocRouteFromHref(href);
        if (internalDoc) {
          return (
            <RouteLink
              to={internalDoc}
              onNavigate={onNavigate}
              className="text-[#38E8FF] underline decoration-[#38E8FF]/40 underline-offset-4 hover:text-white hover:decoration-white transition-colors"
            >
              {children}
            </RouteLink>
          );
        }

        const safeHref = sanitizeLinkHref(href);
        if (!safeHref) {
          return <span className="text-[#C8CCE0]">{children}</span>;
        }
        if (safeHref.startsWith('#')) {
          return (
            <a
              href={safeHref}
              onClick={(e) => {
                e.preventDefault();
                jumpToHeading(safeHref.slice(1));
              }}
              className="text-[#38E8FF] underline decoration-[#38E8FF]/40 underline-offset-4 hover:text-white transition-colors"
            >
              {children}
            </a>
          );
        }
        return (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#38E8FF] underline decoration-[#38E8FF]/40 underline-offset-4 hover:text-white transition-colors break-words"
          >
            {children}
          </a>
        );
      },
      // Do not render arbitrary remote images from untrusted markdown
      img: ({ alt }) => (
        <span className="inline-block my-2 text-xs font-mono text-[#A5A9BC]">
          [Image: {alt || 'External visual available in GitHub source'}]
        </span>
      ),
    };
  }, [copiedAnchorId, copyHeadingAnchor, jumpToHeading, onNavigate]);

  const relatedDocs = OFFICIAL_DOCS_ORDER.filter((r) => r !== docRoute);

  const renderSidebarNavigation = () => (
    <div className="space-y-6">
      {/* Document switcher */}
      <div className="space-y-2">
        <p className="px-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#8B91A8]">
          Documentation &amp; Legal
        </p>
        <nav aria-label="Documentation and legal pages" className="space-y-1">
          {OFFICIAL_DOCS_ORDER.map((routeKey) => {
            const item = OFFICIAL_DOCS[routeKey];
            const Icon = DOC_ICONS[routeKey];
            const isActive = routeKey === docRoute;
            return (
              <RouteLink
                key={routeKey}
                to={routeKey}
                onNavigate={onNavigate}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#38E8FF]/12 text-[#38E8FF] border border-[#38E8FF]/30'
                    : 'text-[#A5A9BC] hover:text-white hover:bg-white/[0.05] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.navLabel}</span>
              </RouteLink>
            );
          })}
        </nav>
      </div>

      {/* In-document search */}
      {state.result?.status === 'success' && (
        <div className="space-y-2.5 pt-4 border-t border-white/[0.08]">
          <label
            htmlFor="docs-search-input"
            className="block px-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#8B91A8]"
          >
            Search Document
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8B91A8]"
              aria-hidden="true"
            />
            <input
              id="docs-search-input"
              type="search"
              placeholder={`Search ${docConfig.navLabel.toLowerCase()}…`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl bg-[#080910] border border-white/12 pl-9 pr-8 py-2 text-xs text-white placeholder-[#6B718A] focus:outline-none focus:border-[#38E8FF]/70"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear documentation search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8B91A8] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {searchQuery.trim().length > 0 && (
            <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
              {searchMatches.length === 0 ? (
                <p className="px-2 py-2 text-xs text-[#A5A9BC]">No matching sections found.</p>
              ) : (
                searchMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => jumpToHeading(m.id)}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/[0.06] transition-colors space-y-0.5 cursor-pointer"
                  >
                    <p className="text-xs font-medium text-[#38E8FF] truncate">{m.heading}</p>
                    <p className="text-[11px] text-[#A5A9BC] line-clamp-2">{m.snippet}</p>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Table of contents */}
      {tocHeadings.length > 0 && searchQuery.trim().length === 0 && (
        <div className="space-y-2.5 pt-4 border-t border-white/[0.08]">
          <p className="px-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#8B91A8]">
            On This Page
          </p>
          <nav
            aria-label="Table of contents"
            className="max-h-[46vh] overflow-y-auto pr-1 space-y-0.5"
          >
            {tocHeadings.map((heading) => {
              const isActive = activeHeadingId === heading.id;
              return (
                <a
                  key={heading.id}
                  href={`#${heading.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    jumpToHeading(heading.id);
                  }}
                  className={`block rounded-lg py-1.5 pr-2 text-xs leading-snug transition-colors ${
                    heading.level === 3 ? 'pl-5' : 'pl-2.5 font-medium'
                  } ${
                    isActive
                      ? 'text-[#38E8FF] bg-[#38E8FF]/10'
                      : 'text-[#A5A9BC] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  {heading.text}
                </a>
              );
            })}
          </nav>
        </div>
      )}

      {/* Source link */}
      <div className="pt-4 border-t border-white/[0.08] px-2">
        <a
          href={docConfig.githubBlobUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A5A9BC] hover:text-[#38E8FF] transition-colors"
        >
          <span>{docConfig.fileName}</span>
          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </div>
  );

  return (
    <div className="relative">
      {/* Reading progress indicator fixed below sticky navbar */}
      <div
        aria-hidden="true"
        className="fixed top-16 left-0 right-0 z-30 h-[2px] bg-white/[0.04] pointer-events-none"
      >
        <div
          className="h-full bg-gradient-to-r from-[#8B5CF6] via-[#00B4FF] to-[#38E8FF] transition-[width] duration-75"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
        <Breadcrumbs currentLabel={docConfig.navLabel} onNavigate={onNavigate} />

        {/* Mobile Document Switcher & Collapsible TOC/Search */}
        <div className="lg:hidden mt-6 space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {OFFICIAL_DOCS_ORDER.map((routeKey) => {
              const item = OFFICIAL_DOCS[routeKey];
              const Icon = DOC_ICONS[routeKey];
              const isActive = routeKey === docRoute;
              return (
                <RouteLink
                  key={routeKey}
                  to={routeKey}
                  onNavigate={onNavigate}
                  aria-current={isActive ? 'page' : undefined}
                  className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors border ${
                    isActive
                      ? 'bg-[#38E8FF]/14 text-[#38E8FF] border-[#38E8FF]/35'
                      : 'bg-[#10121D] text-[#A5A9BC] border-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.navLabel}</span>
                </RouteLink>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setMobileTocOpen((prev) => !prev)}
            aria-expanded={mobileTocOpen}
            className="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-[#10121D] border border-white/12 text-sm text-white cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="w-4 h-4 text-[#38E8FF]" aria-hidden="true" />
              <span>Search &amp; Table of Contents</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#A5A9BC] transition-transform ${
                mobileTocOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {mobileTocOpen && (
            <div className="veyra-glass-card rounded-2xl p-4 space-y-4">
              {state.result?.status === 'success' && (
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8B91A8]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    placeholder={`Search ${docConfig.navLabel.toLowerCase()}…`}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-xl bg-[#080910] border border-white/12 pl-9 pr-8 py-2.5 text-sm text-white placeholder-[#6B718A] focus:outline-none focus:border-[#38E8FF]/70"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B91A8] hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}

              {searchQuery.trim() ? (
                <div className="space-y-1 max-h-60 overflow-y-auto">
                  {searchMatches.length === 0 ? (
                    <p className="text-xs text-[#A5A9BC] py-2">No matching sections found.</p>
                  ) : (
                    searchMatches.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => jumpToHeading(m.id)}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] space-y-0.5 cursor-pointer"
                      >
                        <p className="text-xs font-medium text-[#38E8FF]">{m.heading}</p>
                        <p className="text-[11px] text-[#A5A9BC] line-clamp-2">{m.snippet}</p>
                      </button>
                    ))
                  )}
                </div>
              ) : (
                <nav aria-label="Mobile table of contents" className="max-h-64 overflow-y-auto space-y-1">
                  {tocHeadings.map((heading) => (
                    <a
                      key={heading.id}
                      href={`#${heading.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        jumpToHeading(heading.id);
                      }}
                      className={`block rounded-lg py-1.5 pr-2 text-xs leading-snug ${
                        heading.level === 3 ? 'pl-5 text-[#A5A9BC]' : 'pl-2 text-[#D6DAE8] font-medium'
                      }`}
                    >
                      {heading.text}
                    </a>
                  ))}
                </nav>
              )}
            </div>
          )}
        </div>

        {/* Main 2-Column Documentation Layout */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Desktop Left Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24">
            <div className="veyra-glass-card rounded-2xl p-4">
              {renderSidebarNavigation()}
            </div>
          </aside>

          {/* Document Content Column */}
          <div className="lg:col-span-9 min-w-0 space-y-8">
            {/* Document Header */}
            <header className="space-y-4 pb-6 border-b border-white/[0.08]">
              <div className="space-y-2">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#38E8FF]">
                  Official Public Record · {docConfig.fileName}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance">
                  {docConfig.title}
                </h1>
                <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed max-w-3xl">
                  {docConfig.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono text-[#A5A9BC]">
                <span>
                  Last updated:{' '}
                  <strong className="text-white font-medium">
                    {state.loading
                      ? 'Checking…'
                      : state.result?.lastUpdated || 'Available on GitHub'}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <a
                  href={docConfig.githubBlobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#38E8FF] hover:text-white transition-colors"
                >
                  <span>View source on GitHub</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  disabled={state.loading || refreshing}
                  onClick={() => void loadDocument(true)}
                  className="inline-flex items-center gap-1.5 text-[#D6DAE8] hover:text-[#38E8FF] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Refresh</span>
                </button>
              </div>

              {state.result?.status === 'success' && state.result.sourceRef === 'pinned-fallback' && (
                <p
                  role="status"
                  className="text-xs text-amber-200/90 bg-[#1A160B] border border-amber-400/30 rounded-xl px-4 py-2.5"
                >
                  Showing the verified pinned revision from GitHub because the latest branch file
                  could not be reached right now.
                </p>
              )}
            </header>

            {/* Body States: Loading / Error / Unavailable / Rendered Markdown */}
            {state.loading ? (
              <div
                role="status"
                aria-live="polite"
                className="veyra-glass-card rounded-3xl p-6 sm:p-10 space-y-5"
              >
                <p className="sr-only">Loading {docConfig.title} from GitHub…</p>
                <div className="h-7 w-2/3 rounded-lg bg-white/[0.07] animate-pulse" />
                <div className="space-y-2.5">
                  <div className="h-4 w-full rounded bg-white/[0.05] animate-pulse" />
                  <div className="h-4 w-11/12 rounded bg-white/[0.05] animate-pulse" />
                  <div className="h-4 w-4/5 rounded bg-white/[0.05] animate-pulse" />
                </div>
                <div className="h-6 w-1/2 rounded-lg bg-white/[0.07] animate-pulse pt-4" />
                <div className="space-y-2.5">
                  <div className="h-4 w-full rounded bg-white/[0.05] animate-pulse" />
                  <div className="h-4 w-5/6 rounded bg-white/[0.05] animate-pulse" />
                  <div className="h-4 w-3/4 rounded bg-white/[0.05] animate-pulse" />
                </div>
                <div className="h-32 w-full rounded-xl bg-white/[0.04] animate-pulse" />
              </div>
            ) : state.result?.status === 'unavailable' ? (
              <div
                role="alert"
                className="veyra-glass-card rounded-3xl p-8 sm:p-12 text-center space-y-4 border border-amber-400/25"
              >
                <FileWarning className="w-10 h-10 text-amber-300 mx-auto" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold text-white">
                  Document Temporarily Unavailable
                </h2>
                <p className="text-sm text-[#A5A9BC] max-w-md mx-auto leading-relaxed">
                  {state.result.errorMessage}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => void loadDocument(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/45 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    <span>Try Again</span>
                  </button>
                  <a
                    href={docConfig.githubBlobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-[#05070E] bg-[#38E8FF] hover:brightness-105 transition-all"
                  >
                    <span>Open on GitHub</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ) : state.result?.status === 'error' ? (
              <div
                role="alert"
                className="veyra-glass-card rounded-3xl p-8 sm:p-12 text-center space-y-4 border border-rose-400/30"
              >
                <AlertCircle className="w-10 h-10 text-rose-300 mx-auto" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold text-white">
                  Unable to Load Document
                </h2>
                <p className="text-sm text-[#A5A9BC] max-w-md mx-auto leading-relaxed">
                  {state.result.errorMessage}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => void loadDocument(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-[#05070E] bg-[#38E8FF] hover:brightness-105 transition-all cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                  <a
                    href={docConfig.githubBlobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/45 transition-colors"
                  >
                    <span>View on GitHub</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ) : (
              <article
                ref={articleRef}
                aria-label={docConfig.title}
                className="veyra-glass-card rounded-3xl p-6 sm:p-9 lg:p-11 overflow-hidden"
              >
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                  {markdown}
                </ReactMarkdown>
              </article>
            )}

            {/* Cross-Links to Related Official Documents */}
            <section aria-labelledby="related-docs-heading" className="pt-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.12em] text-[#8B91A8]">
                <FileText className="w-3.5 h-3.5 text-[#38E8FF]" aria-hidden="true" />
                <h2 id="related-docs-heading">Related Documentation &amp; Legal Pages</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedDocs.map((routeKey) => {
                  const item = OFFICIAL_DOCS[routeKey];
                  const Icon = DOC_ICONS[routeKey];
                  return (
                    <RouteLink
                      key={routeKey}
                      to={routeKey}
                      onNavigate={onNavigate}
                      className="group veyra-glass-card rounded-2xl p-5 flex flex-col gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
                    >
                      <div className="flex items-center gap-2.5 text-[#38E8FF]">
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="font-display text-base font-semibold text-white group-hover:text-[#38E8FF] transition-colors">
                          {item.navLabel}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#A5A9BC] leading-relaxed flex-1">
                        {item.shortSummary}
                      </p>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D6DAE8] group-hover:text-[#38E8FF] transition-colors">
                        <span>Read {item.navLabel}</span>
                        <ArrowRight
                          className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </RouteLink>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
