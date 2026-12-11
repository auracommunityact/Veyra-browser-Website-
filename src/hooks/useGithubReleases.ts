import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchOfficialGithubReleases,
  type OfficialReleasesResult,
  type ReleaseFetchError,
} from '../services/githubReleases';

export interface UseGithubReleasesState {
  status: 'loading' | 'success' | 'error';
  data: OfficialReleasesResult | null;
  error: ReleaseFetchError | null;
  isRefreshing: boolean;
  retry: () => void;
  refresh: () => void;
}

function normalizeError(err: unknown): ReleaseFetchError {
  if (err && typeof err === 'object' && 'kind' in err && 'message' in err) {
    return err as ReleaseFetchError;
  }
  return {
    kind: 'network',
    message: 'Unable to load release information from GitHub right now. Please try again.',
  };
}

export function useGithubReleases(): UseGithubReleasesState {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [data, setData] = useState<OfficialReleasesResult | null>(null);
  const [error, setError] = useState<ReleaseFetchError | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(async (forceRefresh: boolean) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (forceRefresh) {
      setIsRefreshing(true);
    } else {
      setStatus('loading');
    }
    setError(null);

    try {
      const result = await fetchOfficialGithubReleases({
        forceRefresh,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setData(result);
      setStatus('success');
      setError(null);
    } catch (err) {
      if (controller.signal.aborted) return;
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(normalizeError(err));
      setStatus((prev) => (prev === 'success' ? 'success' : 'error'));
    } finally {
      if (!controller.signal.aborted) {
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void load(false);
    return () => {
      abortRef.current?.abort();
    };
  }, [load]);

  const retry = useCallback(() => {
    setStatus('loading');
    void load(true);
  }, [load]);

  const refresh = useCallback(() => {
    void load(true);
  }, [load]);

  return {
    status,
    data,
    error,
    isRefreshing,
    retry,
    refresh,
  };
}
