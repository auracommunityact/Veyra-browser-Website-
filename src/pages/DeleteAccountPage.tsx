import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  ACCOUNT_DELETION_CONFIG,
  BRAND_CONFIG,
  REPOSITORY_CONFIG,
  type PageRoute,
} from '../config/veyraConfig';
import { useFirebase } from '../context/FirebaseContext';
import {
  isValidDeletionEndpoint,
  requestSecureAccountDeletion,
} from '../services/accountDeletion';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';
import { VeyraLogo } from '../components/VeyraLogo';

interface DeleteAccountPageProps {
  onNavigate: (page: PageRoute) => void;
  onAccountDeleted: () => void;
}

const CONFIRMATION_PHRASE = 'DELETE';

export const DeleteAccountPage: React.FC<DeleteAccountPageProps> = ({
  onNavigate,
  onAccountDeleted,
}) => {
  const {
    user,
    authReady,
    authError,
    isSigningIn,
    signInWithGoogle,
    reauthenticateWithGoogle,
    signOutUser,
  } = useFirebase();

  const [acknowledgedPermanent, setAcknowledgedPermanent] = useState(false);
  const [typedConfirmation, setTypedConfirmation] = useState('');
  const [deletionState, setDeletionState] = useState<
    'idle' | 'deleting' | 'requires_recent_login' | 'auth_error' | 'deleted' | 'error'
  >('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const inFlightRef = useRef(false);

  const backendReady = isValidDeletionEndpoint(ACCOUNT_DELETION_CONFIG.endpoint);
  const isConfirmed =
    acknowledgedPermanent && typedConfirmation.trim().toUpperCase() === CONFIRMATION_PHRASE;
  const canExecuteDeletion = Boolean(
    user && backendReady && isConfirmed && deletionState !== 'deleting'
  );

  const handleContinueWithGoogle = async () => {
    setDeletionState('idle');
    setStatusMessage('');
    await signInWithGoogle();
  };

  const handleReauthenticate = async () => {
    setStatusMessage('');
    const refreshed = await reauthenticateWithGoogle();
    if (refreshed) {
      setDeletionState('idle');
      setStatusMessage('Re-authentication complete. You may now confirm permanent deletion.');
    }
  };

  const handleSwitchAccount = async () => {
    setAcknowledgedPermanent(false);
    setTypedConfirmation('');
    setDeletionState('idle');
    setStatusMessage('');
    await signOutUser();
  };

  const handleDeleteAccount = async () => {
    if (!canExecuteDeletion || inFlightRef.current) return;

    inFlightRef.current = true;
    setDeletionState('deleting');
    setStatusMessage('');

    try {
      const result = await requestSecureAccountDeletion();

      if (result.status === 'deleted') {
        await signOutUser().catch(() => {
          // Firebase Auth account is already removed on the backend
        });
        setAcknowledgedPermanent(false);
        setTypedConfirmation('');
        setDeletionState('deleted');
        setStatusMessage(result.message);
        onAccountDeleted();
        return;
      }

      if (result.status === 'requires_recent_login') {
        setDeletionState('requires_recent_login');
        setStatusMessage(result.message);
        return;
      }

      if (result.status === 'auth_error') {
        setDeletionState('auth_error');
        setStatusMessage(result.message);
        return;
      }

      setDeletionState('error');
      setStatusMessage(result.message);
    } finally {
      inFlightRef.current = false;
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-10">
      {/* Header */}
      <header className="space-y-5 pb-8 border-b border-white/[0.08]">
        <Breadcrumbs currentLabel="Delete Account" onNavigate={onNavigate} />

        <div className="flex items-center gap-3.5">
          <VeyraLogo variant="transparent" className="w-11 h-11 shrink-0" />
          <div>
            <p className="text-xs font-mono text-[#38E8FF]">
              {BRAND_CONFIG.name} · {BRAND_CONFIG.developer}
            </p>
            <h1
              className="font-display font-bold tracking-tight text-white"
              style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.75rem)' }}
            >
              Account Deletion
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed max-w-3xl">
          This public page explains how to permanently delete your {BRAND_CONFIG.name} account and
          associated personal data, including what is removed, what may be retained under legal
          obligations, and how to contact our team for assistance.
        </p>

        {/* Permanent Deletion Warning */}
        <div
          role="alert"
          className="rounded-2xl bg-rose-500/10 border border-rose-400/35 p-5 flex items-start gap-3.5"
        >
          <ShieldAlert className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-white">
              Account deletion is permanent and cannot be undone
            </p>
            <p className="text-xs sm:text-sm text-rose-100/85 leading-relaxed">
              Once processed by the verified deletion backend, your profile, personal support
              records linked to your account, and your Firebase Authentication sign-in account are
              permanently removed. Shared application content and other users&rsquo; records are
              never affected.
            </p>
          </div>
        </div>
      </header>

      {/* Main Deletion Workflow Card */}
      <section
        aria-labelledby="deletion-workflow-heading"
        className="veyra-glass-card rounded-3xl p-6 sm:p-8 lg:p-10 space-y-6 border border-[#00B4FF]/20"
      >
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-[#38E8FF]">Automated Verification &amp; Deletion</p>
          <h2
            id="deletion-workflow-heading"
            className="font-display text-xl sm:text-2xl font-bold text-white"
          >
            Verify Your Account
          </h2>
          <p className="text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
            Authentication uses the existing {BRAND_CONFIG.name} Firebase Google Sign-In
            configuration. The backend verifies your Firebase ID token directly—no user ID sent by
            the browser is ever trusted on its own.
          </p>
        </div>

        {/* Success State */}
        {deletionState === 'deleted' ? (
          <div
            role="status"
            className="rounded-2xl bg-[#38E8FF]/10 border border-[#38E8FF]/35 p-6 space-y-4"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#38E8FF] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-white">Account Permanently Deleted</h3>
                <p className="text-sm text-[#C8CCE0] leading-relaxed">{statusMessage}</p>
                <p className="text-xs text-[#A5A9BC] pt-1">
                  You have been signed out of this session.
                </p>
              </div>
            </div>
            <RouteLink
              to="home"
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/15 transition-colors"
            >
              Return to Homepage
            </RouteLink>
          </div>
        ) : !authReady ? (
          <p className="text-sm text-[#A5A9BC]">Checking authentication status…</p>
        ) : !user ? (
          /* Step 1: Signed Out — Continue with Google */
          <div className="rounded-2xl bg-[#080910] border border-white/[0.08] p-6 space-y-4">
            <p className="text-sm text-[#C8CCE0] leading-relaxed">
              Sign in with the Google account connected to your {BRAND_CONFIG.name} profile to
              continue. You do not need to sign in to read the data-deletion disclosures below.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void handleContinueWithGoogle()}
                className="inline-flex items-center justify-center gap-3 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#0066CC] via-[#0077E6] to-[#00B4FF] hover:brightness-110 disabled:opacity-60 transition-all shadow-[0_0_24px_rgba(0,180,255,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.48-1.69 4.35-5.51 4.35-3.32 0-6.02-2.75-6.02-6.18s2.7-6.18 6.02-6.18c1.89 0 3.15.81 3.87 1.5l2.64-2.55C17 3.21 14.8 2.25 12.17 2.25 6.83 2.25 2.5 6.58 2.5 12s4.33 9.75 9.67 9.75c5.58 0 9.28-3.92 9.28-9.45 0-.64-.07-1.12-.1-1.2Z"
                  />
                </svg>
                <span>{isSigningIn ? 'Signing in…' : 'Continue with Google'}</span>
              </button>
            </div>
            {authError && (
              <p role="alert" className="text-xs text-rose-300">
                {authError}
              </p>
            )}
          </div>
        ) : (
          /* Step 2 & 3: Authenticated — Review Identity, Confirm, Execute (when backend exists) */
          <div className="space-y-5">
            {/* Authenticated Account Card */}
            <div className="rounded-2xl bg-[#080910] border border-white/[0.09] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-mono text-[#38E8FF]">Authenticated Account</p>
                <p className="text-sm sm:text-base font-semibold text-white truncate">
                  {user.email || user.displayName || 'Google Account'}
                </p>
                <p className="text-[11px] font-mono text-[#A5A9BC] break-all">
                  Firebase UID: {user.uid}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleSwitchAccount()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-[#A5A9BC] hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out / Switch</span>
              </button>
            </div>

            {/* Backend Not Yet Configured Warning */}
            {!backendReady && (
              <div
                role="status"
                className="rounded-2xl bg-amber-500/10 border border-amber-400/35 p-5 space-y-2.5"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="w-5 h-5 text-amber-300 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-white">
                      Secure Deletion Backend Not Configured Yet
                    </p>
                    <p className="text-xs sm:text-sm text-amber-100/85 leading-relaxed">
                      This static website has no deployed server-side account-deletion endpoint yet,
                      so the final deletion button is intentionally disabled. No account or data
                      will be reported as deleted until the backend endpoint verifies your ID token,
                      cleans up all associated records, and deletes your Firebase Authentication
                      account.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Explicit Confirmation Controls */}
            <div className="rounded-2xl bg-[#080910] border border-white/[0.08] p-5 space-y-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acknowledgedPermanent}
                  onChange={(e) => setAcknowledgedPermanent(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-white/25 bg-[#10121D] text-rose-500 focus:ring-[#38E8FF]"
                />
                <span className="text-xs sm:text-sm text-[#C8CCE0] leading-relaxed">
                  I understand that deleting my account{' '}
                  <strong className="text-white">{user.email || user.uid}</strong> is permanent and
                  cannot be undone, and that my personal data linked to this account will be
                  removed.
                </span>
              </label>

              <div className="space-y-1.5 max-w-sm">
                <label
                  htmlFor="delete-confirm-phrase"
                  className="block text-xs font-medium text-[#A5A9BC]"
                >
                  Type <span className="font-mono text-white">{CONFIRMATION_PHRASE}</span> to
                  confirm
                </label>
                <input
                  id="delete-confirm-phrase"
                  type="text"
                  autoComplete="off"
                  value={typedConfirmation}
                  onChange={(e) => setTypedConfirmation(e.target.value)}
                  placeholder={CONFIRMATION_PHRASE}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#10121D] border border-white/15 text-sm font-mono text-white placeholder:text-[#A5A9BC]/40 focus:outline-none focus:ring-2 focus:ring-rose-400/40 focus:border-rose-400/60"
                />
              </div>

              {(deletionState === 'requires_recent_login' || deletionState === 'auth_error') && (
                <div
                  role="alert"
                  className="rounded-xl bg-amber-500/10 border border-amber-400/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <p className="text-xs sm:text-sm text-amber-100">{statusMessage}</p>
                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={() => void handleReauthenticate()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-amber-500/20 hover:bg-amber-500/30 border border-amber-300/40 transition-colors whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isSigningIn ? 'Verifying…' : 'Sign in Again with Google'}</span>
                  </button>
                </div>
              )}

              {deletionState === 'error' && statusMessage && (
                <p role="alert" className="text-xs sm:text-sm text-rose-300">
                  {statusMessage}
                </p>
              )}

              {deletionState === 'idle' && statusMessage && (
                <p role="status" className="text-xs sm:text-sm text-[#38E8FF]">
                  {statusMessage}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={!canExecuteDeletion}
                  onClick={() => void handleDeleteAccount()}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:bg-rose-950/60 disabled:text-rose-200/50 disabled:border disabled:border-rose-400/20 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                >
                  <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {deletionState === 'deleting'
                      ? 'Deleting Account & Data…'
                      : 'Permanently Delete My Account'}
                  </span>
                </button>
                {!backendReady && (
                  <span className="text-xs font-mono text-[#A5A9BC]">
                    Deletion endpoint URL is missing or invalid
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Google Play Data Deletion Disclosure Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Deletion Instructions */}
        <section className="veyra-glass-card rounded-2xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-[#38E8FF] shrink-0" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-white">
              Account Deletion Instructions
            </h2>
          </div>
          <ol className="space-y-2.5 text-sm text-[#C8CCE0] list-decimal list-inside leading-relaxed">
            <li>Open this page and click <strong className="text-white">Continue with Google</strong>.</li>
            <li>Verify your account email and Firebase UID shown after signing in.</li>
            <li>Check the permanent-deletion acknowledgement and type <span className="font-mono text-white">DELETE</span>.</li>
            <li>If prompted, re-authenticate with Google to confirm recent sign-in.</li>
            <li>Submit the deletion request to the live VEYRA account-deletion service.</li>
            <li>After data cleanup and Auth removal both succeed, you are signed out and returned to the homepage.</li>
          </ol>
        </section>

        {/* Types of Data Deleted */}
        <section className="veyra-glass-card rounded-2xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-2.5">
            <Database className="w-4 h-4 text-[#38E8FF] shrink-0" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-white">
              Types of Data Deleted
            </h2>
          </div>
          <ul className="space-y-2.5 text-sm text-[#C8CCE0] leading-relaxed">
            <li>
              <strong className="text-white">Firebase Authentication account</strong> — your sign-in
              record and linked Google provider entry (removed only after data cleanup completes).
            </li>
            <li>
              <strong className="text-white">User profile (<code className="font-mono text-xs text-[#38E8FF]">users/&#123;uid&#125;</code>)</strong>{' '}
              — display name, email address, and profile timestamps stored in Firestore.
            </li>
            <li>
              <strong className="text-white">Support submissions (<code className="font-mono text-xs text-[#38E8FF]">supportSubmissions</code>)</strong>{' '}
              — bug reports, feature requests, and feedback documents where{' '}
              <code className="font-mono text-xs text-[#38E8FF]">ownerId == uid</code>.
            </li>
            <li className="text-[#A5A9BC] text-xs leading-relaxed pt-1">
              Note: This website codebase does not store files in Firebase Storage. Any additional
              Firestore collections or Storage paths used exclusively by the VEYRA Android app must
              be confirmed in the Android repository and included in the backend cleanup job before
              enabling deletion.
            </li>
          </ul>
        </section>

        {/* Data Retained & Retention Policy */}
        <section className="veyra-glass-card rounded-2xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#38E8FF] shrink-0" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-white">
              Retained Data &amp; Retention Period
            </h2>
          </div>
          <p className="text-sm text-[#C8CCE0] leading-relaxed">
            {ACCOUNT_DELETION_CONFIG.retentionSummary}
          </p>
          <p className="text-xs text-[#A5A9BC] leading-relaxed">
            Shared project data, public documentation, and other users&rsquo; submissions are never
            modified or deleted.
          </p>
        </section>

        {/* Contact & Assistance */}
        <section className="veyra-glass-card rounded-2xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#38E8FF] shrink-0" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-white">
              Contact for Deletion Assistance
            </h2>
          </div>
          <p className="text-sm text-[#C8CCE0] leading-relaxed">
            If you cannot access your Google account or need manual assistance from{' '}
            {BRAND_CONFIG.developer}, contact us through our official channels:
          </p>
          <div className="space-y-2 text-xs font-mono">
            <a
              href={ACCOUNT_DELETION_CONFIG.supportContactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#080910] border border-white/[0.07] text-[#38E8FF] hover:border-[#38E8FF]/45 transition-colors"
            >
              <span>{BRAND_CONFIG.developerDomain}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
            <a
              href={ACCOUNT_DELETION_CONFIG.privacyPolicyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#080910] border border-white/[0.07] text-[#A5A9BC] hover:text-white hover:border-white/20 transition-colors"
            >
              <span>PRIVACY_POLICY.md ({REPOSITORY_CONFIG.name})</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
            <a
              href={ACCOUNT_DELETION_CONFIG.securityPolicyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#080910] border border-white/[0.07] text-[#A5A9BC] hover:text-white hover:border-white/20 transition-colors"
            >
              <span>SECURITY.md ({REPOSITORY_CONFIG.name})</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
            <RouteLink
              to="support"
              onNavigate={onNavigate}
              className="inline-flex items-center gap-1.5 text-[#38E8FF] hover:text-white pt-1 transition-colors"
            >
              <span>Open Support Page</span>
            </RouteLink>
          </div>
        </section>
      </div>
    </div>
  );
};
