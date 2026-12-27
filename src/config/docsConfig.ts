import type { PageRoute } from './veyraConfig.ts';

export type DocRoute = 'documentation' | 'privacy-policy' | 'terms-of-service';

export interface DocHeading {
  id: string;
  text: string;
  level: 2 | 3 | 4;
}

export interface OfficialDocConfig {
  id: DocRoute;
  fileName: string;
  navLabel: string;
  title: string;
  description: string;
  shortSummary: string;
  path: string;
  rawMainUrl: string;
  rawPinnedUrl: string;
  githubBlobUrl: string;
  commitsApiUrl: string;
  pinnedDateFallback: string;
}

export const DOCS_REPO_OWNER = 'auracommunityact';
export const DOCS_REPO_NAME = 'Aura-Browser-App';
export const DOCS_PINNED_SHA = '78ecc1fb5fb5e982da920692a5352a0b945467f4';
export const DOCS_PINNED_DATE = '2026-12-27T10:19:52Z';

function buildDocUrls(fileName: string) {
  return {
    rawMainUrl: `https://raw.githubusercontent.com/${DOCS_REPO_OWNER}/${DOCS_REPO_NAME}/main/${fileName}`,
    rawPinnedUrl: `https://raw.githubusercontent.com/${DOCS_REPO_OWNER}/${DOCS_REPO_NAME}/${DOCS_PINNED_SHA}/${fileName}`,
    githubBlobUrl: `https://github.com/${DOCS_REPO_OWNER}/${DOCS_REPO_NAME}/blob/${DOCS_PINNED_SHA}/${fileName}`,
    commitsApiUrl: `https://api.github.com/repos/${DOCS_REPO_OWNER}/${DOCS_REPO_NAME}/commits?path=${encodeURIComponent(fileName)}&per_page=1`,
    pinnedDateFallback: DOCS_PINNED_DATE,
  };
}

export const OFFICIAL_DOCS: Record<DocRoute, OfficialDocConfig> = {
  documentation: {
    id: 'documentation',
    fileName: 'DOCUMENTATION.md',
    navLabel: 'Documentation',
    title: 'VEYRA Browser Documentation',
    description:
      'Official public product, feature, navigation, and user guide for VEYRA Browser by AURA COMMUNITY ACT, loaded directly from GitHub.',
    shortSummary: 'Complete product guide, features, navigation map, and settings reference.',
    path: '/documentation/',
    ...buildDocUrls('DOCUMENTATION.md'),
  },
  'privacy-policy': {
    id: 'privacy-policy',
    fileName: 'PRIVACY_POLICY.md',
    navLabel: 'Privacy Policy',
    title: 'Privacy Policy',
    description:
      'Official VEYRA Browser Privacy Policy detailing data collection, local storage, permissions, and privacy disclosures, loaded directly from GitHub.',
    shortSummary: 'Data handling, permissions, local storage, and user privacy rights.',
    path: '/privacy-policy/',
    ...buildDocUrls('PRIVACY_POLICY.md'),
  },
  'terms-of-service': {
    id: 'terms-of-service',
    fileName: 'TERMS_OF_SERVICE.md',
    navLabel: 'Terms of Service',
    title: 'Terms of Service',
    description:
      'Official VEYRA Browser Terms of Service outlining acceptable use, account rules, AI limitations, and service terms, loaded directly from GitHub.',
    shortSummary: 'Usage terms, eligibility, subscriptions, AI notices, and limitations.',
    path: '/terms-of-service/',
    ...buildDocUrls('TERMS_OF_SERVICE.md'),
  },
};

export const OFFICIAL_DOCS_ORDER: DocRoute[] = [
  'documentation',
  'privacy-policy',
  'terms-of-service',
];

export function isDocRoute(route: PageRoute | 'not-found'): route is DocRoute {
  return (
    route === 'documentation' ||
    route === 'privacy-policy' ||
    route === 'terms-of-service'
  );
}

/**
 * Resolves relative Markdown doc links (e.g. "PRIVACY_POLICY.md") or GitHub blob links
 * targeting the three official docs to internal website routes for seamless navigation.
 */
export function resolveDocRouteFromHref(rawHref: string | undefined): DocRoute | null {
  if (!rawHref) return null;
  const cleaned = rawHref.trim().split('#')[0].split('?')[0];
  if (!cleaned) return null;

  const lower = cleaned.toLowerCase();
  if (
    lower === 'documentation.md' ||
    lower === './documentation.md' ||
    lower === '/documentation.md' ||
    lower.endsWith(`/${DOCS_REPO_OWNER}/${DOCS_REPO_NAME}/blob/`.toLowerCase() + 'main/documentation.md') ||
    lower.endsWith('/aura-browser-app/blob/' + DOCS_PINNED_SHA + '/documentation.md')
  ) {
    return 'documentation';
  }
  if (
    lower === 'privacy_policy.md' ||
    lower === './privacy_policy.md' ||
    lower === '/privacy_policy.md' ||
    lower.endsWith(`/${DOCS_REPO_OWNER}/${DOCS_REPO_NAME}/blob/`.toLowerCase() + 'main/privacy_policy.md') ||
    lower.endsWith('/aura-browser-app/blob/' + DOCS_PINNED_SHA + '/privacy_policy.md')
  ) {
    return 'privacy-policy';
  }
  if (
    lower === 'terms_of_service.md' ||
    lower === './terms_of_service.md' ||
    lower === '/terms_of_service.md' ||
    lower.endsWith(`/${DOCS_REPO_OWNER}/${DOCS_REPO_NAME}/blob/`.toLowerCase() + 'main/terms_of_service.md') ||
    lower.endsWith('/aura-browser-app/blob/' + DOCS_PINNED_SHA + '/terms_of_service.md')
  ) {
    return 'terms-of-service';
  }
  return null;
}

/**
 * Strictly validates link protocols before rendering anchors from external Markdown.
 */
export function sanitizeLinkHref(rawHref: string | undefined): string | null {
  if (!rawHref) return null;
  const trimmed = rawHref.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('#')) return trimmed;

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function stripInlineMarkdown(raw: string): string {
  return raw
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\s+#*$/, '')
    .trim();
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/**
 * Extracts h2-h4 headings from raw Markdown while ignoring lines inside fenced code blocks,
 * guaranteeing deterministic unique IDs shared between the TOC and heading renderer.
 */
export function extractHeadings(markdown: string): DocHeading[] {
  const lines = markdown.split(/\r?\n/);
  const headings: DocHeading[] = [];
  const usedCounts = new Map<string, number>();

  let fenceMarker: string | null = null;

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (!fenceMarker) {
        fenceMarker = marker;
      } else if (fenceMarker === marker) {
        fenceMarker = null;
      }
      continue;
    }
    if (fenceMarker) continue;

    const headingMatch = line.match(/^(#{2,4})\s+(.+?)\s*$/);
    if (!headingMatch) continue;

    const level = headingMatch[1].length as 2 | 3 | 4;
    const text = stripInlineMarkdown(headingMatch[2]);
    if (!text) continue;

    const baseSlug = slugifyHeading(text) || `section-${headings.length + 1}`;
    const prevCount = usedCounts.get(baseSlug) ?? 0;
    usedCounts.set(baseSlug, prevCount + 1);
    const id = prevCount === 0 ? baseSlug : `${baseSlug}-${prevCount}`;

    headings.push({ id, text, level });
  }

  return headings;
}

/**
 * Extracts a "Last Updated" date declared inside the document body if present.
 */
export function extractLastUpdatedFromMarkdown(markdown: string): string | null {
  const match = markdown.match(/\*\*Last Updated:\*\*\s*([^\n\r`]+)/i);
  if (match && match[1]) {
    const cleaned = match[1].replace(/[*_]+/g, '').trim();
    if (cleaned.length > 0 && !cleaned.startsWith('[')) {
      return cleaned;
    }
  }
  return null;
}

export function formatDocDate(isoOrLabel: string | null): string | null {
  if (!isoOrLabel) return null;
  const parsed = Date.parse(isoOrLabel);
  if (Number.isNaN(parsed)) return isoOrLabel;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(parsed));
}
