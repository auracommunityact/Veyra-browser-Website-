import {
  OFFICIAL_DOCS,
  extractLastUpdatedFromMarkdown,
  formatDocDate,
  type DocRoute,
} from '../config/docsConfig';

export type DocFetchStatus = 'success' | 'unavailable' | 'error';

export interface DocFetchResult {
  status: DocFetchStatus;
  markdown: string;
  lastUpdated: string | null;
  sourceRef: 'main' | 'pinned-fallback';
  errorMessage?: string;
}

interface CachedDocEntry {
  savedAt: number;
  data: DocFetchResult;
}

const CACHE_PREFIX = 'veyra_doc_cache_v1_';
const CACHE_TTL_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 12000;

function readCache(docRoute: DocRoute): DocFetchResult | null {
  try {
    const raw = window.sessionStorage.getItem(`${CACHE_PREFIX}${docRoute}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedDocEntry;
    if (!parsed || typeof parsed.savedAt !== 'number' || !parsed.data) return null;
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return null;
    if (parsed.data.status !== 'success' || !parsed.data.markdown) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache(docRoute: DocRoute, data: DocFetchResult): void {
  if (data.status !== 'success') return;
  try {
    const entry: CachedDocEntry = { savedAt: Date.now(), data };
    window.sessionStorage.setItem(`${CACHE_PREFIX}${docRoute}`, JSON.stringify(entry));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

async function fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(timer);
  }
}

function looksLikeHtmlErrorPage(text: string): boolean {
  const head = text.trimStart().slice(0, 200).toLowerCase();
  return head.startsWith('<!doctype html') || head.startsWith('<html');
}

async function fetchLatestCommitDate(commitsApiUrl: string): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(commitsApiUrl, {
      method: 'GET',
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return null;
    const payload: unknown = await res.json();
    if (Array.isArray(payload) && payload.length > 0) {
      const first = payload[0] as { commit?: { committer?: { date?: unknown }; author?: { date?: unknown } } };
      const dateStr = first?.commit?.committer?.date ?? first?.commit?.author?.date;
      if (typeof dateStr === 'string' && dateStr.length > 0) {
        return formatDocDate(dateStr);
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Dynamically fetches the latest public Markdown document from GitHub without
 * credentials or tokens. Falls back to the verified pinned commit SHA only if
 * the `main` branch raw URL cannot be reached.
 */
export async function fetchOfficialDocument(
  docRoute: DocRoute,
  options?: { bypassCache?: boolean }
): Promise<DocFetchResult> {
  if (!options?.bypassCache) {
    const cached = readCache(docRoute);
    if (cached) return cached;
  }

  const config = OFFICIAL_DOCS[docRoute];

  const tryFetchRaw = async (
    url: string,
    sourceRef: 'main' | 'pinned-fallback'
  ): Promise<{ ok: true; text: string; sourceRef: 'main' | 'pinned-fallback' } | { ok: false; status: number }> => {
    try {
      const res = await fetchWithTimeout(url, {
        method: 'GET',
        cache: options?.bypassCache ? 'no-store' : 'default',
      });
      if (!res.ok) return { ok: false, status: res.status };
      const text = await res.text();
      if (!text.trim() || looksLikeHtmlErrorPage(text)) {
        return { ok: false, status: 502 };
      }
      return { ok: true, text, sourceRef };
    } catch {
      return { ok: false, status: 0 };
    }
  };

  let fetched = await tryFetchRaw(config.rawMainUrl, 'main');
  if (!fetched.ok) {
    // Only fall back to the verified pinned commit revision if main failed transiently
    const fallback = await tryFetchRaw(config.rawPinnedUrl, 'pinned-fallback');
    if (fallback.ok) {
      fetched = fallback;
    } else {
      const isUnavailable = fetched.status === 404 && fallback.status === 404;
      return {
        status: isUnavailable ? 'unavailable' : 'error',
        markdown: '',
        lastUpdated: null,
        sourceRef: 'main',
        errorMessage: isUnavailable
          ? `${config.fileName} is currently unavailable in the public GitHub repository.`
          : 'Unable to load the document from GitHub right now. Check your connection and try again.',
      };
    }
  }

  const declaredDate = extractLastUpdatedFromMarkdown(fetched.text);
  const commitDate =
    fetched.sourceRef === 'main'
      ? await fetchLatestCommitDate(config.commitsApiUrl)
      : formatDocDate(config.pinnedDateFallback);

  const result: DocFetchResult = {
    status: 'success',
    markdown: fetched.text,
    lastUpdated: declaredDate || commitDate || formatDocDate(config.pinnedDateFallback),
    sourceRef: fetched.sourceRef,
  };

  writeCache(docRoute, result);
  return result;
}
