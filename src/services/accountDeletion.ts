import { auth } from '../firebase';
import { ACCOUNT_DELETION_CONFIG } from '../config/veyraConfig';

export interface DeletionApiResult {
  status: 'deleted' | 'requires_recent_login' | 'not_configured' | 'error';
  message: string;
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
 * Calls the verified backend account-deletion endpoint with the caller's Firebase ID token.
 * Never sends a client-trusted UID in the request body; the backend must derive the UID
 * exclusively from verifying the Bearer ID token.
 */
export async function requestSecureAccountDeletion(): Promise<DeletionApiResult> {
  const endpoint = ACCOUNT_DELETION_CONFIG.endpoint;
  if (!isValidDeletionEndpoint(endpoint)) {
    return {
      status: 'not_configured',
      message:
        'No verified account-deletion backend endpoint is configured yet. Account deletion cannot run until the backend endpoint is deployed and verified.',
    };
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    return {
      status: 'error',
      message: 'Please sign in with Google before requesting account deletion.',
    };
  }

  let idToken: string;
  try {
    // Force refresh so the backend receives a fresh token containing recent auth_time
    idToken = await currentUser.getIdToken(true);
  } catch {
    return {
      status: 'requires_recent_login',
      message: 'Your sign-in session could not be refreshed. Please re-authenticate with Google.',
    };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ confirmPermanentDeletion: true }),
    });

    let payload: Record<string, unknown> | null = null;
    try {
      payload = (await response.json()) as Record<string, unknown>;
    } catch {
      payload = null;
    }

    if (response.status === 401 && payload?.code === 'REQUIRES_RECENT_LOGIN') {
      return {
        status: 'requires_recent_login',
        message:
          'For your security, please re-authenticate with Google to confirm this deletion request.',
      };
    }

    if (!response.ok) {
      const serverMessage =
        typeof payload?.error === 'string' && payload.error.trim().length > 0
          ? payload.error
          : `Deletion request failed (HTTP ${response.status}). No success was reported.`;
      return {
        status: 'error',
        message: serverMessage,
      };
    }

    if (payload?.deleted !== true) {
      return {
        status: 'error',
        message:
          'The backend did not confirm complete deletion of your data and account. Please try again or contact support.',
      };
    }

    return {
      status: 'deleted',
      message: 'Your VEYRA account and associated personal data have been permanently deleted.',
    };
  } catch {
    return {
      status: 'error',
      message:
        'Unable to reach the account-deletion backend endpoint. Your account was not reported as deleted.',
    };
  }
}
