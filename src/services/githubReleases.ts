/**
 * Official GitHub Releases integration for VEYRA Browser (Android).
 *
 * Security & Truthfulness Guarantees:
 * - Only queries and trusts https://github.com/AuraCommunityActOfficial/VEYRA-Browser-Android
 * - Never sends or exposes GitHub tokens or secrets in frontend code
 * - Excludes drafts, prereleases, and GitHub auto-generated source ZIP/tarball archives
 * - Only accepts .apk assets whose browser_download_url points to the official GitHub repo
 * - Never fabricates versions, file sizes, checksums, download counts, or signed status
 * - Implements in-memory + sessionStorage caching with ETag conditional revalidation and rate-limit handling
 */

export const OFFICIAL_GITHUB_OWNER = 'AuraCommunityActOfficial';
export const OFFICIAL_GITHUB_REPO = 'VEYRA-Browser-Android';
export const OFFICIAL_RELEASES_API_URL = `https://api.github.com/repos/${OFFICIAL_GITHUB_OWNER}/${OFFICIAL_GITHUB_REPO}/releases?per_page=20`;
export const OFFICIAL_RELEASES_PAGE_URL = `https://github.com/${OFFICIAL_GITHUB_OWNER}/${OFFICIAL_GITHUB_REPO}/releases`;

const OFFICIAL_REPO_PATH_PREFIX = `/${OFFICIAL_GITHUB_OWNER.toLowerCase()}/${OFFICIAL_GITHUB_REPO.toLowerCase()}/releases/`;
const OFFICIAL_DOWNLOAD_PATH_PREFIX = `${OFFICIAL_REPO_PATH_PREFIX}download/`;

const CACHE_STORAGE_KEY = 'veyra_official_github_releases_v1';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes safe cache window

interface RawGithubAsset {
  id?: unknown;
  name?: unknown;
  size?: unknown;
  state?: unknown;
  content_type?: unknown;
  browser_download_url?: unknown;
  updated_at?: unknown;
  digest?: unknown;
}

interface RawGithubRelease {
  id?: unknown;
  tag_name?: unknown;
  name?: unknown;
  body?: unknown;
  draft?: unknown;
  prerelease?: unknown;
  html_url?: unknown;
  published_at?: unknown;
  created_at?: unknown;
  assets?: unknown;
}

export interface VerifiedApkAsset {
  id: number;
  name: string;
  size: number;
  downloadUrl: string;
  contentType: string;
  updatedAt: string | null;
  githubDigestSha256: string | null;
}

export interface ChecksumAssetLink {
  name: string;
  downloadUrl: string;
}

export interface Sha256VerificationInfo {
  /** 64-character lowercase hex SHA-256 digest if published by GitHub API or release notes */
  hash: string | null;
  /** Where the hash came from — never fabricated */
  source: 'github_asset_digest' | 'release_notes' | null;
  /** Optional companion checksum file published alongside the APK on GitHub Releases */
  checksumAsset: ChecksumAssetLink | null;
}

export interface OfficialStableRelease {
  id: number;
  tagName: string;
  name: string;
  version: string;
  publishedAt: string | null;
  htmlUrl: string;
  body: string;
  /** Primary valid .apk asset for direct download, or null if this release contains no .apk */
  primaryApk: VerifiedApkAsset | null;
  /** All valid .apk assets attached to this release */
  apkAssets: VerifiedApkAsset[];
  /** SHA-256 verification metadata extracted strictly from GitHub API / release notes */
  sha256: Sha256VerificationInfo;
}

export interface OfficialReleasesResult {
  /** Newest stable, non-draft, non-prerelease release that has at least one verified .apk asset */
  latestApkRelease: OfficialStableRelease | null;
  /** Earlier stable, non-draft, non-prerelease releases (excluding latestApkRelease) */
  previousReleases: OfficialStableRelease[];
  /** Total stable non-draft, non-prerelease releases returned by GitHub */
  stableReleaseCount: number;
  /** Timestamp (ms) when this payload was verified against GitHub */
  fetchedAt: number;
  /** True if served from local cache because GitHub rate-limited a refresh */
  servedStaleFromCache: boolean;
  /** Optional rate-limit metadata reported by GitHub headers */
  rateLimitRemaining: number | null;
  rateLimitResetAt: number | null;
}

export interface ReleaseFetchError {
  kind: 'rate_limited' | 'network' | 'http' | 'invalid_response';
  message: string;
  statusCode?: number;
  rateLimitResetAt?: number | null;
}

interface CachedReleasePayload {
  etag: string | null;
  fetchedAt: number;
  rawReleases: RawGithubRelease[];
  rateLimitRemaining: number | null;
  rateLimitResetAt: number | null;
}

let memoryCache: CachedReleasePayload | null = null;
let inFlightRequest: Promise<OfficialReleasesResult> | null = null;

/**
 * Strictly validates that a URL is an HTTPS link under the official GitHub repository's releases path.
 * Prevents untrusted redirects, third-party mirrors, or javascript:/data: URLs.
 */
export function isOfficialGithubReleaseUrl(url: unknown): url is string {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.toLowerCase() === 'github.com' &&
      parsed.pathname.toLowerCase().startsWith(OFFICIAL_REPO_PATH_PREFIX)
    );
  } catch {
    return false;
  }
}

/**
 * Strictly validates that an asset URL points to an official GitHub release download asset.
 */
export function isOfficialGithubAssetUrl(url: unknown): url is string {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.toLowerCase() === 'github.com' &&
      parsed.pathname.toLowerCase().startsWith(OFFICIAL_DOWNLOAD_PATH_PREFIX)
    );
  } catch {
    return false;
  }
}

/**
 * Strictly validates that an asset is a real Android APK file hosted on the official repository.
 * Explicitly rejects source code ZIPs, tarballs, signature files, and checksum text files.
 */
export function isValidOfficialApkAsset(asset: RawGithubAsset): asset is RawGithubAsset & {
  id: number;
  name: string;
  size: number;
  browser_download_url: string;
} {
  if (!asset || typeof asset !== 'object') return false;
  if (typeof asset.id !== 'number' || !Number.isFinite(asset.id)) return false;
  if (typeof asset.name !== 'string') return false;

  const normalizedName = asset.name.trim().toLowerCase();
  // Must end strictly with .apk (never .zip, .tar.gz, .apk.sha256, .apk.asc, .idsig)
  if (!normalizedName.endsWith('.apk') || normalizedName.length <= 4) return false;

  // Reject empty or invalid sizes
  if (typeof asset.size !== 'number' || !Number.isFinite(asset.size) || asset.size <= 0) {
    return false;
  }

  // Reject incomplete/draft asset uploads
  if (typeof asset.state === 'string' && asset.state.toLowerCase() !== 'uploaded') {
    return false;
  }

  // Must come strictly from https://github.com/AuraCommunityActOfficial/VEYRA-Browser-Android/releases/download/...
  if (!isOfficialGithubAssetUrl(asset.browser_download_url)) return false;

  try {
    const parsed = new URL(asset.browser_download_url);
    if (!parsed.pathname.toLowerCase().endsWith('.apk')) return false;
  } catch {
    return false;
  }

  return true;
}

function extractDigestSha256(digest: unknown): string | null {
  if (typeof digest !== 'string') return null;
  const match = digest.trim().match(/^sha256:([a-fA-F0-9]{64})$/i);
  return match ? match[1].toLowerCase() : null;
}

function isChecksumAsset(asset: RawGithubAsset): asset is RawGithubAsset & {
  name: string;
  browser_download_url: string;
} {
  if (!asset || typeof asset !== 'object') return false;
  if (typeof asset.name !== 'string') return false;
  if (!isOfficialGithubAssetUrl(asset.browser_download_url)) return false;

  const lower = asset.name.trim().toLowerCase();
  return (
    lower.endsWith('.sha256') ||
    lower.endsWith('.sha256sum') ||
    lower.includes('sha256') ||
    lower === 'checksums.txt' ||
    lower === 'sha256sums' ||
    lower === 'sha256sums.txt'
  );
}

function extractSha256FromReleaseBody(body: string, apkFileName: string | null): string | null {
  if (!body) return null;

  // First prefer a hash appearing on the same line as the specific APK file name
  if (apkFileName) {
    const escapedName = apkFileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const sameLineMatch = body.match(
      new RegExp(`([a-fA-F0-9]{64})\\s+\\*?${escapedName}|${escapedName}[^\\n]*?([a-fA-F0-9]{64})`, 'i')
    );
    const candidate = sameLineMatch?.[1] || sameLineMatch?.[2];
    if (candidate) return candidate.toLowerCase();
  }

  // Otherwise match an explicit SHA-256 labeled hash in the release notes
  const labeledMatch = body.match(/sha-?256[^\n]{0,40}?([a-fA-F0-9]{64})/i);
  if (labeledMatch?.[1]) {
    return labeledMatch[1].toLowerCase();
  }

  return null;
}

/**
 * Deterministic selection when a release includes multiple valid APK assets (e.g., ABI splits).
 * Prefers universal / arm64-v8a release builds over debug/armeabi builds without inventing metadata.
 */
function sortApkAssets(assets: VerifiedApkAsset[]): VerifiedApkAsset[] {
  const score = (name: string): number => {
    const lower = name.toLowerCase();
    let points = 0;
    if (lower.includes('universal')) points += 40;
    if (lower.includes('arm64')) points += 30;
    if (lower.includes('release')) points += 15;
    if (lower.includes('debug')) points -= 50;
    if (lower.includes('x86')) points -= 10;
    return points;
  };

  return [...assets].sort((a, b) => score(b.name) - score(a.name));
}

export function normalizeOfficialReleases(
  rawReleases: RawGithubRelease[],
  meta: {
    fetchedAt: number;
    servedStaleFromCache: boolean;
    rateLimitRemaining: number | null;
    rateLimitResetAt: number | null;
  }
): OfficialReleasesResult {
  const stableReleases: OfficialStableRelease[] = [];

  for (const raw of rawReleases) {
    if (!raw || typeof raw !== 'object') continue;
    // Strictly exclude drafts and prereleases
    if (raw.draft === true || raw.prerelease === true) continue;
    if (typeof raw.id !== 'number' || !Number.isFinite(raw.id)) continue;
    if (typeof raw.tag_name !== 'string' || !raw.tag_name.trim()) continue;

    const htmlUrl = isOfficialGithubReleaseUrl(raw.html_url)
      ? raw.html_url
      : OFFICIAL_RELEASES_PAGE_URL;

    const rawAssets = Array.isArray(raw.assets) ? (raw.assets as RawGithubAsset[]) : [];

    const validApks: VerifiedApkAsset[] = [];
    let checksumAsset: ChecksumAssetLink | null = null;

    for (const asset of rawAssets) {
      if (isValidOfficialApkAsset(asset)) {
        validApks.push({
          id: asset.id,
          name: asset.name.trim(),
          size: asset.size,
          downloadUrl: asset.browser_download_url,
          contentType:
            typeof asset.content_type === 'string' && asset.content_type.trim()
              ? asset.content_type.trim()
              : 'application/vnd.android.package-archive',
          updatedAt: typeof asset.updated_at === 'string' ? asset.updated_at : null,
          githubDigestSha256: extractDigestSha256(asset.digest),
        });
      } else if (!checksumAsset && isChecksumAsset(asset)) {
        checksumAsset = {
          name: asset.name.trim(),
          downloadUrl: asset.browser_download_url,
        };
      }
    }

    const sortedApks = sortApkAssets(validApks);
    const primaryApk = sortedApks[0] ?? null;
    const body = typeof raw.body === 'string' ? raw.body.trim() : '';

    const githubHash = primaryApk?.githubDigestSha256 ?? null;
    const notesHash = githubHash ? null : extractSha256FromReleaseBody(body, primaryApk?.name ?? null);

    const sha256: Sha256VerificationInfo = {
      hash: githubHash ?? notesHash,
      source: githubHash ? 'github_asset_digest' : notesHash ? 'release_notes' : null,
      checksumAsset,
    };

    const tagName = raw.tag_name.trim();
    const displayName =
      typeof raw.name === 'string' && raw.name.trim().length > 0 ? raw.name.trim() : tagName;
    const publishedAt =
      typeof raw.published_at === 'string' && raw.published_at.trim()
        ? raw.published_at
        : typeof raw.created_at === 'string' && raw.created_at.trim()
          ? raw.created_at
          : null;

    stableReleases.push({
      id: raw.id,
      tagName,
      name: displayName,
      version: tagName,
      publishedAt,
      htmlUrl,
      body,
      primaryApk,
      apkAssets: sortedApks,
      sha256,
    });
  }

  // Sort descending by publication timestamp (newest first)
  stableReleases.sort((a, b) => {
    const timeA = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const timeB = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return (Number.isNaN(timeB) ? 0 : timeB) - (Number.isNaN(timeA) ? 0 : timeA);
  });

  const latestApkRelease = stableReleases.find((r) => r.primaryApk !== null) ?? null;
  const previousReleases = stableReleases.filter((r) =>
    latestApkRelease ? r.id !== latestApkRelease.id : true
  );

  return {
    latestApkRelease,
    previousReleases,
    stableReleaseCount: stableReleases.length,
    fetchedAt: meta.fetchedAt,
    servedStaleFromCache: meta.servedStaleFromCache,
    rateLimitRemaining: meta.rateLimitRemaining,
    rateLimitResetAt: meta.rateLimitResetAt,
  };
}

function readCachedPayload(): CachedReleasePayload | null {
  if (memoryCache) return memoryCache;
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.sessionStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedReleasePayload>;
    if (
      typeof parsed.fetchedAt === 'number' &&
      Array.isArray(parsed.rawReleases)
    ) {
      memoryCache = {
        etag: typeof parsed.etag === 'string' ? parsed.etag : null,
        fetchedAt: parsed.fetchedAt,
        rawReleases: parsed.rawReleases,
        rateLimitRemaining:
          typeof parsed.rateLimitRemaining === 'number' ? parsed.rateLimitRemaining : null,
        rateLimitResetAt:
          typeof parsed.rateLimitResetAt === 'number' ? parsed.rateLimitResetAt : null,
      };
      return memoryCache;
    }
  } catch {
    // Ignore storage access/parse errors in restricted browsing contexts
  }
  return null;
}

function writeCachedPayload(payload: CachedReleasePayload): void {
  memoryCache = payload;
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

function parseNumberHeader(headers: Headers, name: string): number | null {
  const val = headers.get(name);
  if (!val) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

export async function fetchOfficialGithubReleases(options?: {
  forceRefresh?: boolean;
  signal?: AbortSignal;
}): Promise<OfficialReleasesResult> {
  const forceRefresh = options?.forceRefresh === true;
  const cached = readCachedPayload();
  const now = Date.now();

  if (!forceRefresh && cached && now - cached.fetchedAt < CACHE_TTL_MS) {
    return normalizeOfficialReleases(cached.rawReleases, {
      fetchedAt: cached.fetchedAt,
      servedStaleFromCache: false,
      rateLimitRemaining: cached.rateLimitRemaining,
      rateLimitResetAt: cached.rateLimitResetAt,
    });
  }

  // Deduplicate concurrent fetches when not forcing a distinct abortable request
  if (!forceRefresh && inFlightRequest) {
    return inFlightRequest;
  }

  const runFetch = async (): Promise<OfficialReleasesResult> => {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
    };
    if (cached?.etag) {
      headers['If-None-Match'] = cached.etag;
    }

    let response: Response;
    try {
      response = await fetch(OFFICIAL_RELEASES_API_URL, {
        method: 'GET',
        headers,
        signal: options?.signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      if (cached) {
        return normalizeOfficialReleases(cached.rawReleases, {
          fetchedAt: cached.fetchedAt,
          servedStaleFromCache: true,
          rateLimitRemaining: cached.rateLimitRemaining,
          rateLimitResetAt: cached.rateLimitResetAt,
        });
      }
      const networkError: ReleaseFetchError = {
        kind: 'network',
        message:
          'Unable to reach the GitHub Releases API right now. Check your connection and try again, or inspect releases directly on GitHub.',
      };
      throw networkError;
    }

    const rateLimitRemaining = parseNumberHeader(response.headers, 'X-RateLimit-Remaining');
    const resetSeconds = parseNumberHeader(response.headers, 'X-RateLimit-Reset');
    const rateLimitResetAt = resetSeconds ? resetSeconds * 1000 : null;
    const etag = response.headers.get('ETag') ?? cached?.etag ?? null;

    // 304 Not Modified — reuse cached payload and refresh timestamp cleanly
    if (response.status === 304 && cached) {
      const refreshed: CachedReleasePayload = {
        ...cached,
        etag,
        fetchedAt: Date.now(),
        rateLimitRemaining,
        rateLimitResetAt,
      };
      writeCachedPayload(refreshed);
      return normalizeOfficialReleases(refreshed.rawReleases, {
        fetchedAt: refreshed.fetchedAt,
        servedStaleFromCache: false,
        rateLimitRemaining,
        rateLimitResetAt,
      });
    }

    // Handle GitHub API rate limiting (403 with remaining 0, or 429)
    if (
      response.status === 429 ||
      (response.status === 403 && rateLimitRemaining === 0)
    ) {
      if (cached) {
        return normalizeOfficialReleases(cached.rawReleases, {
          fetchedAt: cached.fetchedAt,
          servedStaleFromCache: true,
          rateLimitRemaining: 0,
          rateLimitResetAt,
        });
      }
      const rateLimitError: ReleaseFetchError = {
        kind: 'rate_limited',
        statusCode: response.status,
        rateLimitResetAt,
        message:
          'GitHub API unauthenticated rate limit was reached for this network. You can retry after the reset window or view releases directly on GitHub.',
      };
      throw rateLimitError;
    }

    if (!response.ok) {
      if (cached) {
        return normalizeOfficialReleases(cached.rawReleases, {
          fetchedAt: cached.fetchedAt,
          servedStaleFromCache: true,
          rateLimitRemaining,
          rateLimitResetAt,
        });
      }
      const httpError: ReleaseFetchError = {
        kind: 'http',
        statusCode: response.status,
        message: `GitHub Releases API returned HTTP ${response.status}. Please retry shortly or visit the official GitHub Releases page directly.`,
      };
      throw httpError;
    }

    let json: unknown;
    try {
      json = await response.json();
    } catch {
      const parseError: ReleaseFetchError = {
        kind: 'invalid_response',
        message: 'Received an unexpected response format from the GitHub Releases API.',
      };
      throw parseError;
    }

    if (!Array.isArray(json)) {
      const shapeError: ReleaseFetchError = {
        kind: 'invalid_response',
        message: 'GitHub Releases API returned a non-list payload.',
      };
      throw shapeError;
    }

    const updatedPayload: CachedReleasePayload = {
      etag,
      fetchedAt: Date.now(),
      rawReleases: json as RawGithubRelease[],
      rateLimitRemaining,
      rateLimitResetAt,
    };
    writeCachedPayload(updatedPayload);

    return normalizeOfficialReleases(updatedPayload.rawReleases, {
      fetchedAt: updatedPayload.fetchedAt,
      servedStaleFromCache: false,
      rateLimitRemaining,
      rateLimitResetAt,
    });
  };

  if (!forceRefresh) {
    inFlightRequest = runFetch().finally(() => {
      inFlightRequest = null;
    });
    return inFlightRequest;
  }

  return runFetch();
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Unknown size';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const decimals = unitIndex >= 2 ? 2 : unitIndex === 1 ? 1 : 0;
  return `${value.toFixed(decimals)} ${units[unitIndex]}`;
}

export function formatReleaseDate(isoDate: string | null): string {
  if (!isoDate) return 'Not published';
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) return 'Not published';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(timestamp));
}

export function formatResetTime(resetAtMs: number | null | undefined): string | null {
  if (!resetAtMs || !Number.isFinite(resetAtMs)) return null;
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(resetAtMs));
}

export interface ReleaseNoteBlock {
  type: 'heading' | 'bullet' | 'paragraph';
  text: string;
}

/**
 * Safely parses markdown-like GitHub release notes into plain React-renderable blocks
 * without ever injecting raw HTML (prevents XSS from untrusted release body text).
 */
export function parseSafeReleaseNotes(body: string): ReleaseNoteBlock[] {
  if (!body.trim()) return [];
  const blocks: ReleaseNoteBlock[] = [];
  const lines = body.replace(/\r\n/g, '\n').split('\n');

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // Strip basic markdown inline markers safely while keeping readable text
    const cleaned = trimmed
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1 ($2)')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1');

    if (/^#{1,6}\s+/.test(cleaned)) {
      blocks.push({
        type: 'heading',
        text: cleaned.replace(/^#{1,6}\s+/, '').trim(),
      });
    } else if (/^[-*•]\s+/.test(cleaned)) {
      blocks.push({
        type: 'bullet',
        text: cleaned.replace(/^[-*•]\s+/, '').trim(),
      });
    } else {
      blocks.push({
        type: 'paragraph',
        text: cleaned,
      });
    }
  }

  return blocks;
}
