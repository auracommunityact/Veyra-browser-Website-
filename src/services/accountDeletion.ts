import { auth } from '../firebase';
import { ACCOUNT_DELETION_CONFIG } from '../config/veyraConfig';

export interface DeletionCleanupSummary {
  supportSubmissionsDeleted?: number;
  userProfileDeleted?: boolean;
  authAccountDeleted?: boolean;
}

export interface DeletionApiResult {
  status:
    | 'deleted'
    | 'requires_recent_login'
    | 'auth_error'
    | 'forbidden'
    | 'rate_limited'
    | 'not_configured'
    | 'error';
  message: string;
  cleanup?: DeletionCleanupSummary;
}

/**
 * Validates that a configured deletion endpoint uses HTTPS (or localhost in dev).
 */
export function isValidDeletionEndpoint(endpoint: string | null): endpoint is string {
  if (!endpoint) return false;
  try {
    const parsed = new URL(endpoint);
    if (parsed.protocol === 'https:') return true;
    if (
      import.meta.env.DEV &&
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Calls the live production Cloudflare Worker account-deletion endpoint with the
 * authenticated user's freshly refreshed Firebase ID token.
 *
 * Never sends a client-supplied UID; the backend derives identity solely from the
 * verified Bearer ID token. Never reports success unless the backend responds with
 * HTTP 2xx AND JSON `{ deleted: true }`.
 */
export async function requestSecureAccountDeletion(): Promise<DeletionApiResult> {
  const endpoint = ACCOUNT_DELETION_CONFIG.endpoint;
  if (!isValidDeletionEndpoint(endpoint)) {
    return {
      status: 'not_configured',
      message:
        'The account-deletion endpoint URL is invalid or missing. Account deletion cannot proceed.',
    };
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    return {
      status: 'auth_error',
      message: 'Please sign in with Google before requesting account deletion.',
    };
  }

  let idToken: string;
  try {
    idToken = await currentUser.getIdToken(true);
  } catch {
    return {
      status: 'requires_recent_login',
      message:
        'Your sign-in session could not be refreshed. Please sign in again with Google and retry.',
    };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ confirmPermanentDeletion: true }),
    });

    let payload: Record<string, unknown> | null = null;
    try {
      payload = (await response.json()) as Record<string, unknown>;
    } catch {
      payload = null;
    }

    const serverError =
      typeof payload?.error === 'string' && payload.error.trim().length > 0
        ? payload.error.trim()
        : null;

    if (response.status === 401) {
      if (payload?.code === 'REQUIRES_RECENT_LOGIN') {
        return {
          status: 'requires_recent_login',
          message:
            serverError ||
            'For your security, recent authentication is required. Please sign in again with Google and retry.',
        };
      }
      return {
        status: 'auth_error',
        message:
          serverError ||
          'Your authentication session is invalid or expired. Please sign in again with Google and retry.',
      };
    }

    if (response.status === 403) {
      return {
        status: 'forbidden',
        message:
          serverError ||
          'This request is not authorized to delete the account from this origin. Please open https://veyra.auracommunityact.me/delete-account/ and try again.',
      };
    }

    if (response.status === 429) {
      return {
        status: 'rate_limited',
        message:
          serverError ||
          'Too many account-deletion requests. Please wait a moment before trying again.',
      };
    }

    if (response.status >= 500) {
      return {
        status: 'error',
        message:
          serverError ||
          `The account-deletion service encountered a server error (HTTP ${response.status}). Your account was not marked as deleted. Please retry shortly.`,
      };
    }

    if (!response.ok) {
      return {
        status: 'error',
        message:
          serverError ||
          `Account deletion request failed (HTTP ${response.status}). Please retry or contact support.`,
      };
    }

    if (payload?.deleted !== true) {
      return {
        status: 'error',
        message:
          'The backend did not confirm complete deletion (deleted: true). Your session was not signed out and no success was reported.',
      };
    }

    const rawCleanup =
      payload.cleanup && typeof payload.cleanup === 'object'
        ? (payload.cleanup as Record<string, unknown>)
        : null;

    return {
      status: 'deleted',
      message: 'Your VEYRA account and associated personal data have been permanently deleted.',
      cleanup: rawCleanup
        ? {
            supportSubmissionsDeleted:
              typeof rawCleanup.supportSubmissionsDeleted === 'number'
                ? rawCleanup.supportSubmissionsDeleted
                : undefined,
            userProfileDeleted:
              typeof rawCleanup.userProfileDeleted === 'boolean'
                ? rawCleanup.userProfileDeleted
                : undefined,
            authAccountDeleted:
              typeof rawCleanup.authAccountDeleted === 'boolean'
                ? rawCleanup.authAccountDeleted
                : undefined,
          }
        : undefined,
    };
  } catch {
    return {
      status: 'error',
      message:
        'Unable to reach the account-deletion server. Check your internet connection and try again. Your account was not marked as deleted.',
    };
  }
}
