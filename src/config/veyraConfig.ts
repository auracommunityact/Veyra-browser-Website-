export type PageRoute =
  | 'home'
  | 'features'
  | 'privacy'
  | 'technology'
  | 'roadmap'
  | 'about'
  | 'download'
  | 'support'
  | 'delete-account'
  | 'closed-beta'
  | 'closed-beta-form'
  | 'documentation'
  | 'privacy-policy'
  | 'terms-of-service'
  | 'admin-beta-testers';

/**
 * Authoritative status taxonomy synchronized with the official
 * AuraCommunityActOfficial/VEYRA-Browser-Android repository.
 */
export type ProjectStatus = 'Planned' | 'In Development' | 'Beta' | 'Implemented' | 'Available';

export interface VeyraFeature {
  id: string;
  index: string;
  title: string;
  description: string;
  category: 'experience' | 'tabs' | 'privacy' | 'downloads' | 'passkeys';
  status: ProjectStatus;
  iconName:
    | 'compass'
    | 'search'
    | 'layout-grid'
    | 'globe'
    | 'history'
    | 'layers'
    | 'eye-off'
    | 'bookmark'
    | 'shield-ban'
    | 'folder-down'
    | 'bell'
    | 'package'
    | 'key-round';
}

export interface TechnologyItem {
  id: string;
  area: string;
  name: string;
  role: string;
  status: ProjectStatus;
  iconName:
    | 'code'
    | 'layout'
    | 'palette'
    | 'globe'
    | 'workflow'
    | 'database'
    | 'sliders'
    | 'key'
    | 'git-branch';
}

export interface RoadmapTask {
  label: string;
  status: ProjectStatus;
}

export interface RoadmapPhase {
  id: string;
  phaseNumber: string;
  title: string;
  summary: string;
  status: ProjectStatus;
  tasks: RoadmapTask[];
}

export interface PrivacyPrinciple {
  id: string;
  index: string;
  title: string;
  summary: string;
  details: string;
  status: ProjectStatus;
}

export interface ReleaseConfig {
  /** Current verified repository milestone */
  projectStage: string;
  /** Exact official GitHub APK download URL */
  apkDownloadUrl: string;
  /** Exact official GitHub Release tag / release notes URL */
  verifiedGithubReleaseUrl: string;
  /** Official APK filename */
  apkFileName: string;
  /** Current app version (e.g. "v1.0.2") */
  currentVersion: string;
  /** Android version code (integer build number) */
  versionCode: number;
  /** Verified APK file size from GitHub Releases */
  fileSize: string;
  /** Published release date from GitHub Releases */
  releaseDate: string;
  /** Optional minimum Android API/version */
  minAndroidVersion: string | null;
  /** Verified SHA-256 checksum from GitHub Releases */
  sha256Checksum: string | null;
  /** Companion SHA256SUMS.txt URL on GitHub Releases */
  sha256AssetUrl: string | null;
  /** When true, public APK download buttons and direct links are disabled for Closed Beta */
  closedBetaActive: boolean;
  /** Honest status summary synced with official GitHub Release */
  statusNotes: string[];
}

export interface ChangelogEntry {
  id: string;
  heading: string;
  status: ProjectStatus;
  items: string[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SupportConfig {
  /**
   * Set to a real backend POST endpoint to enable direct online form submission.
   * When null, forms validate inputs locally and provide a copyable formatted report
   * or GitHub issue guidance instead of faking submission success.
   */
  submissionEndpoint: string | null;
  supportEmail: string | null;
  developerWebsite: string;
  productWebsite: string;
}

export const BRAND_CONFIG = {
  name: 'VEYRA Browser',
  shortName: 'VEYRA',
  tagline: 'Fast, Smart & Private.',
  developer: 'AURA COMMUNITY ACT',
  productDomain: 'veyra.auracommunityact.me',
  developerDomain: 'auracommunityact.me',
  platform: 'Android',
  category: 'Web Browser',
  description:
    'VEYRA Browser is a fast, smart, and privacy-focused Android browser by AURA COMMUNITY ACT, built with Mozilla GeckoView and currently offered through a limited Google Play Closed Beta.',
  mission: 'Making everyday Android browsing faster, smarter, and more private.',
  projectStatusLabel: 'v1.0.2 (Build 3) · Closed Beta via Google Play Testing',
  copyrightYear: 2026,
} as const;

const REPO_BASE_URL = 'https://github.com/AuraCommunityActOfficial/VEYRA-Browser-Android';

export const REPOSITORY_CONFIG = {
  url: REPO_BASE_URL,
  organizationUrl: 'https://github.com/AuraCommunityActOfficial',
  name: 'VEYRA-Browser-Android',
  branch: 'main',
  organization: 'AURA COMMUNITY ACT',
  platform: 'Android',
  license: 'Proprietary (Publicly Viewable on GitHub)',
  visibility: 'Public',
  technologySummary: 'Mozilla GeckoView, Android (com.veyra.aurastudio), Kotlin & Jetpack Compose direction',
  links: {
    repository: REPO_BASE_URL,
    readme: `${REPO_BASE_URL}/blob/main/README.md`,
    roadmap: `${REPO_BASE_URL}/blob/main/ROADMAP.md`,
    changelog: `${REPO_BASE_URL}/blob/main/CHANGELOG.md`,
    privacyPolicy: `${REPO_BASE_URL}/blob/main/PRIVACY_POLICY.md`,
    termsOfUse: `${REPO_BASE_URL}/blob/main/TERMS_OF_USE.md`,
    security: `${REPO_BASE_URL}/blob/main/SECURITY.md`,
    contributing: `${REPO_BASE_URL}/blob/main/CONTRIBUTING.md`,
    license: `${REPO_BASE_URL}/blob/main/LICENSE.md`,
    docs: `${REPO_BASE_URL}/tree/main/docs`,
    issues: `${REPO_BASE_URL}/issues`,
    releases: `${REPO_BASE_URL}/releases`,
    releasesApi: 'https://api.github.com/repos/AuraCommunityActOfficial/VEYRA-Browser-Android/releases',
  },
} as const;

export const SPONSOR_CONFIG = {
  title: 'Support VEYRA Development',
  description:
    'Help us build a faster, smarter and more private browsing experience. Your support helps VEYRA Browser grow, improve and reach more users.',
  githubRepositoryUrl: REPO_BASE_URL,
  razorpayUrl: 'https://rzp.io/rzp/Veyra-browser',
  primaryButtonLabel: '❤️ Sponsor VEYRA',
  secondaryButtonLabel: 'Support via Razorpay',
  githubSponsorGuidance:
    'Open the official GitHub repository and use the Sponsor button in the repository header to view funding options.',
} as const;

/**
 * OFFICIAL RELEASE CONFIGURATION
 * Synchronized with the published GitHub Release v1.0.0 on AuraCommunityActOfficial/VEYRA-Browser-Android.
 */
export const RELEASE_CONFIG: ReleaseConfig = {
  projectStage: 'Closed Beta · Google Play Testing',
  apkDownloadUrl:
    'https://github.com/AuraCommunityActOfficial/VEYRA-Browser-Android/releases/download/v1.0.0/VEYRA-Browser-v1.0.0-release.apk',
  verifiedGithubReleaseUrl:
    'https://github.com/AuraCommunityActOfficial/VEYRA-Browser-Android/releases/tag/v1.0.0',
  apkFileName: 'VEYRA-Browser-v1.0.0-release.apk',
  currentVersion: 'v1.0.2',
  versionCode: 3,
  fileSize: '518.16 MB',
  releaseDate: 'Dec 11, 2026',
  minAndroidVersion: null,
  sha256Checksum: 'cae62a1b75efeda8300ea6aece3649c8539a9647a78d0eabe2a33783835bae3b',
  sha256AssetUrl:
    'https://github.com/AuraCommunityActOfficial/VEYRA-Browser-Android/releases/download/v1.0.0/SHA256SUMS.txt',
  closedBetaActive: true,
  statusNotes: [
    'VEYRA Browser is currently distributed through a limited Closed Beta program via Google Play Testing.',
    'Public direct APK downloads are disabled while Closed Beta testing is active. Apply on the Closed Beta page to request an invitation.',
  ],
};

export interface GooglePlayConfig {
  /** Verified public Google Play Store listing URL, or null while not publicly launched. */
  listingUrl: string | null;
  /** True only when listingUrl is a valid public Google Play app details URL. */
  isAvailable: boolean;
  /** Untouched official Google Play badge artwork hosted locally. */
  badgeAssetPath: string;
  /** Compact status label rendered alongside the badge prior to public launch. */
  statusLabel: string;
  /** Clear distinction between public Play Store availability and Closed Beta testing. */
  availabilityNote: string;
}

/**
 * Central public Google Play Store listing configuration.
 * Keep null until the official public Play Store listing is live.
 * Optionally set VITE_GOOGLE_PLAY_URL at build time with a valid
 * https://play.google.com/store/apps/details?id=... URL to activate the badge automatically.
 */
const DEFAULT_GOOGLE_PLAY_URL: string | null = null;

function resolveValidPlayStoreUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'play.google.com' &&
      parsed.pathname === '/store/apps/details' &&
      parsed.searchParams.has('id')
    ) {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

const envGooglePlayUrl =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  typeof import.meta.env.VITE_GOOGLE_PLAY_URL === 'string'
    ? import.meta.env.VITE_GOOGLE_PLAY_URL
    : null;

const validatedGooglePlayUrl = resolveValidPlayStoreUrl(envGooglePlayUrl ?? DEFAULT_GOOGLE_PLAY_URL);

const envBaseUrl =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  typeof import.meta.env.BASE_URL === 'string' &&
  import.meta.env.BASE_URL.trim().length > 0
    ? import.meta.env.BASE_URL.trim()
    : '/';

const normalizedBaseUrl = envBaseUrl.endsWith('/') ? envBaseUrl : `${envBaseUrl}/`;

export const GOOGLE_PLAY_CONFIG: GooglePlayConfig = {
  listingUrl: validatedGooglePlayUrl,
  isAvailable: Boolean(validatedGooglePlayUrl),
  badgeAssetPath: `${normalizedBaseUrl}google-play-badge.png`,
  statusLabel: 'COMING SOON',
  availabilityNote:
    'Public Google Play release coming soon — not yet publicly available and separate from limited Closed Beta access.',
};

/**
 * Verified release & repository changelog entries.
 */
export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    id: 'v1-0-0-closed-beta',
    heading: 'v1.0.0 — Initial Android Release & Closed Beta Transition',
    status: 'Available',
    items: [
      'Published VEYRA Browser v1.0.0 for Android (package ID: com.veyra.aurastudio) powered by Mozilla GeckoView.',
      'Delivered modern browser interface, web search & URL navigation, tab management, download management, user authentication support, Ghost Mode private browsing, and browser settings.',
      'PC Mode is temporarily hidden in v1.0.0 while development and testing continue.',
      'Transitioned active public distribution to a limited Google Play Closed Beta program while direct public APK downloads are paused.',
    ],
  },
  {
    id: 'unreleased-scaffold',
    heading: 'Documentation & Repository Foundation',
    status: 'Available',
    items: [
      'Established public repository documentation, architecture notes, roadmap, security policy, privacy policy, and terms of use.',
      'Published issue and pull-request templates for structured community feedback and responsible vulnerability disclosure.',
    ],
  },
];

/**
 * VEYRA Browser feature catalog.
 * Features verified in the published v1.0.0 release notes are marked "Available".
 * Features still being expanded or not yet verified in v1.0.0 remain honestly marked "In Development" or "Planned".
 */
export const VEYRA_FEATURES: VeyraFeature[] = [
  {
    id: 'modern-browser-interface',
    index: '01',
    title: 'Modern Browser Interface',
    description:
      'A clean, distraction-free Android browser interface designed for responsive everyday navigation and intuitive customization.',
    category: 'experience',
    status: 'Available',
    iconName: 'compass',
  },
  {
    id: 'website-search-address-bar',
    index: '02',
    title: 'Website Search & Address Bar',
    description:
      'Unified web search and URL navigation with responsive loading feedback and clear handling of page navigation errors.',
    category: 'experience',
    status: 'Available',
    iconName: 'search',
  },
  {
    id: 'home-page-shortcuts',
    index: '03',
    title: 'Home Page & Website Shortcuts',
    description:
      'A focused start screen with customizable website shortcuts for quick one-tap access to frequent destinations.',
    category: 'experience',
    status: 'Planned',
    iconName: 'layout-grid',
  },
  {
    id: 'real-website-favicons',
    index: '04',
    title: 'Real Website Favicons',
    description:
      'Automatic loading and updating of website favicons across tabs, shortcuts, bookmarks, and recently visited entries with clean fallbacks.',
    category: 'experience',
    status: 'Planned',
    iconName: 'globe',
  },
  {
    id: 'recently-visited-websites',
    index: '05',
    title: 'Recently Visited Websites',
    description:
      'Quickly revisit frequent sites with an organized recently visited section kept locally on your Android device.',
    category: 'experience',
    status: 'Planned',
    iconName: 'history',
  },
  {
    id: 'multiple-browser-tabs',
    index: '06',
    title: 'Multiple Browser Tabs',
    description:
      'Create, switch, and manage multiple browsing tabs backed by Mozilla GeckoView session lifecycle handling.',
    category: 'tabs',
    status: 'Available',
    iconName: 'layers',
  },
  {
    id: 'private-browsing',
    index: '07',
    title: 'Private Browsing (Ghost Mode)',
    description:
      'Dedicated Ghost Mode private browsing sessions separated from normal browsing activity, with transparent privacy boundaries.',
    category: 'privacy',
    status: 'Available',
    iconName: 'eye-off',
  },
  {
    id: 'bookmarks-browsing-history',
    index: '08',
    title: 'Bookmarks & Browsing History',
    description:
      'Organized bookmarks, searchable local browsing history, and simple controls to clear stored browsing data.',
    category: 'tabs',
    status: 'Planned',
    iconName: 'bookmark',
  },
  {
    id: 'privacy-content-blocking',
    index: '09',
    title: 'Privacy & Content Blocking',
    description:
      'Browser-level content blocking controls and per-site permission management designed with honest scope disclosure.',
    category: 'privacy',
    status: 'In Development',
    iconName: 'shield-ban',
  },
  {
    id: 'download-manager',
    index: '10',
    title: 'Download Management',
    description:
      'Built-in download management included in v1.0.0 to track downloaded files directly inside VEYRA Browser.',
    category: 'downloads',
    status: 'Available',
    iconName: 'folder-down',
  },
  {
    id: 'download-progress-notifications',
    index: '11',
    title: 'Download Progress Notifications',
    description:
      'Native Android notification tray progress updates and cancellation controls respecting system notification permissions.',
    category: 'downloads',
    status: 'Planned',
    iconName: 'bell',
  },
  {
    id: 'apk-installation-handoff',
    index: '12',
    title: 'APK Installation Hand-off',
    description:
      'Safe hand-off of downloaded APK files to Android’s official system Package Installer only after explicit user confirmation.',
    category: 'downloads',
    status: 'Planned',
    iconName: 'package',
  },
  {
    id: 'passkey-webauthn-support',
    index: '13',
    title: 'Passkey & WebAuthn Support',
    description:
      'Passwordless WebAuthn/passkey sign-in through supported GeckoView and Android Credential Manager APIs.',
    category: 'passkeys',
    status: 'Planned',
    iconName: 'key-round',
  },
];

/**
 * TECHNOLOGY STACK
 * GeckoView is verified in the published v1.0.0 release; remaining architectural components reflect documented direction.
 */
export const TECHNOLOGY_STACK: TechnologyItem[] = [
  {
    id: 'mozilla-geckoview',
    area: 'Browser Engine',
    name: 'Mozilla GeckoView',
    role: 'Dedicated web rendering runtime verified in VEYRA Browser v1.0.0, providing session isolation, navigation delegates, and modern web compatibility.',
    status: 'Available',
    iconName: 'globe',
  },
  {
    id: 'kotlin',
    area: 'Language',
    name: 'Kotlin',
    role: 'Primary Android application language direction emphasizing type safety, immutable UI state, and maintainable module boundaries.',
    status: 'In Development',
    iconName: 'code',
  },
  {
    id: 'jetpack-compose',
    area: 'UI Framework',
    name: 'Jetpack Compose',
    role: 'Declarative Android UI direction for modern browsing controls, tabs, download queue, and settings screens.',
    status: 'In Development',
    iconName: 'layout',
  },
  {
    id: 'material-3',
    area: 'Design System',
    name: 'Material 3',
    role: 'Adaptive Android design components, accessible touch targets, and cohesive dark/light surface styling.',
    status: 'In Development',
    iconName: 'palette',
  },
  {
    id: 'coroutines-flow',
    area: 'Async & State',
    name: 'Kotlin Coroutines & Flow',
    role: 'Structured concurrency and observable reactive streams separating browser-engine and download state from UI.',
    status: 'Planned',
    iconName: 'workflow',
  },
  {
    id: 'android-room',
    area: 'Local Database',
    name: 'Android Room Database',
    role: 'Structured on-device persistence direction for bookmarks, browsing history, shortcuts, and download records.',
    status: 'Planned',
    iconName: 'database',
  },
  {
    id: 'android-datastore',
    area: 'Preferences',
    name: 'Android DataStore',
    role: 'Asynchronous, type-safe local storage direction for non-sensitive user preferences and browser settings.',
    status: 'Planned',
    iconName: 'sliders',
  },
  {
    id: 'credential-manager',
    area: 'Credentials',
    name: 'Android Credential Manager',
    role: 'Platform API direction for WebAuthn/passkey sign-in flows without storing private keys or plaintext passwords in app preferences.',
    status: 'Planned',
    iconName: 'key',
  },
  {
    id: 'github-actions',
    area: 'Continuous Integration',
    name: 'GitHub Actions',
    role: 'Automated build, verification, and deployment workflows supporting VEYRA’s web and documentation infrastructure.',
    status: 'Available',
    iconName: 'git-branch',
  },
];

/**
 * OFFICIAL DEVELOPMENT ROADMAP
 * Reflects both the published v1.0.0 release / active Closed Beta and documented upcoming milestones.
 */
export const ROADMAP_PHASES: RoadmapPhase[] = [
  {
    id: 'phase-0',
    phaseNumber: 'Phase 0',
    title: 'Project foundation',
    summary:
      'Establish the official Android repository, documentation, privacy/security policies, and project governance.',
    status: 'Implemented',
    tasks: [
      { label: 'Create official Android repository and release channel.', status: 'Implemented' },
      { label: 'Establish documentation, privacy policy, and security guidelines.', status: 'Implemented' },
      { label: 'Publish initial v1.0.0 Android release notes and checksum verification.', status: 'Implemented' },
      { label: 'Complete third-party dependency and license inventory review.', status: 'In Development' },
    ],
  },
  {
    id: 'phase-1',
    phaseNumber: 'Phase 1',
    title: 'Core browsing release (v1.0.0)',
    summary:
      'Ship the initial GeckoView-powered Android browser experience with modern UI, tabs, search, downloads, and Ghost Mode.',
    status: 'Available',
    tasks: [
      { label: 'GeckoView browsing engine integration.', status: 'Implemented' },
      { label: 'Modern browser UI, web search, and URL navigation.', status: 'Implemented' },
      { label: 'Multiple tab management and browser settings.', status: 'Implemented' },
      { label: 'User authentication support.', status: 'Implemented' },
      { label: 'Download management baseline.', status: 'Implemented' },
      { label: 'Home shortcuts, favicons, bookmarks & history expansion.', status: 'Planned' },
    ],
  },
  {
    id: 'phase-2',
    phaseNumber: 'Phase 2',
    title: 'Privacy & Closed Beta testing',
    summary:
      'Validate Ghost Mode, stability, device compatibility, and privacy controls with selected Google Play Closed Beta testers.',
    status: 'In Development',
    tasks: [
      { label: 'Private browsing with Ghost Mode.', status: 'Implemented' },
      { label: 'Limited Google Play Closed Beta testing program.', status: 'In Development' },
      { label: 'Expanded content-blocking architecture and filter governance.', status: 'Planned' },
      { label: 'Site permissions and per-origin controls refinement.', status: 'Planned' },
      { label: 'PC Mode testing (temporarily hidden in v1.0.0).', status: 'In Development' },
    ],
  },
  {
    id: 'phase-3',
    phaseNumber: 'Phase 3',
    title: 'Enhanced downloads & credentials',
    summary:
      'Expand download notifications, retry/resume reliability, safe APK hand-off, and WebAuthn/passkey compatibility.',
    status: 'Planned',
    tasks: [
      { label: 'Android notification progress and cancellation controls.', status: 'Planned' },
      { label: 'Retry/resume support where server and platform allow.', status: 'Planned' },
      { label: 'Safe APK hand-off to Android Package Installer.', status: 'Planned' },
      { label: 'WebAuthn/passkey support and lifecycle testing.', status: 'Planned' },
    ],
  },
  {
    id: 'phase-4',
    phaseNumber: 'Phase 4',
    title: 'Public Google Play readiness',
    summary:
      'Complete real-device compatibility verification, accessibility review, store listing compliance, and public release.',
    status: 'Planned',
    tasks: [
      { label: 'Accessibility and localization review.', status: 'Planned' },
      { label: 'Expanded device compatibility testing from beta feedback.', status: 'Planned' },
      { label: 'Final privacy policy, account-deletion, and Play Console review.', status: 'In Development' },
      { label: 'Production Google Play rollout after Closed Beta sign-off.', status: 'Planned' },
    ],
  },
];

/**
 * PRIVACY & SECURITY PRINCIPLES
 */
export const PRIVACY_PRINCIPLES: PrivacyPrinciple[] = [
  {
    id: 'privacy-principles',
    index: '01',
    title: 'Ghost Mode & Transparent Privacy',
    summary:
      'Separate private browsing sessions from normal activity and state clearly what private browsing can and cannot protect.',
    details:
      'Private browsing does not hide your activity from destination websites, network operators, employers, schools, or ISPs, and VEYRA never silently changes Android’s device-wide Private DNS setting.',
    status: 'Available',
  },
  {
    id: 'user-controlled-permissions',
    index: '02',
    title: 'User-Controlled Permissions',
    summary:
      'Request only permissions required for an explicit, user-visible feature—camera, microphone, location, notifications, and file access are asked in context.',
    details:
      'Per-site permission prompts and site controls continue to be refined alongside GeckoView permission delegates and local browsing data controls.',
    status: 'In Development',
  },
  {
    id: 'safe-download-handling',
    index: '03',
    title: 'Safe Download & APK Handling',
    summary:
      'Respect Android scoped storage, handle untrusted downloads cautiously, and never bypass Android’s system APK installation confirmation.',
    details:
      'Downloaded files are never trusted by extension alone. Installing an APK always requires explicit user confirmation through Android’s official Package Installer.',
    status: 'In Development',
  },
  {
    id: 'passkey-security',
    index: '04',
    title: 'Passkey & Credential Security',
    summary:
      'Planned WebAuthn/passkey sign-ins use supported GeckoView and Android Credential Manager APIs—never storing private keys or plaintext passwords in app preferences.',
    details:
      'Credential callbacks are designed to be lifecycle-safe across screen rotation and process recreation, treating user cancellation as a normal outcome.',
    status: 'Planned',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'what-is-veyra',
    question: 'What is VEYRA Browser?',
    answer:
      'VEYRA Browser is a fast, smart, and privacy-focused Android browser developed by AURA COMMUNITY ACT and powered by Mozilla GeckoView.',
  },
  {
    id: 'current-status',
    question: 'How can I download VEYRA Browser right now?',
    answer:
      'VEYRA Browser v1.0.0 is currently distributed through a limited Closed Beta program via Google Play Testing. Public direct APK downloads are paused while testing is active. Apply on the Closed Beta page with your Google Account Gmail address and Android device details to be considered for an invitation.',
  },
  {
    id: 'verified-features',
    question: 'Which features are included in v1.0.0?',
    answer:
      'According to the official v1.0.0 release notes, VEYRA Browser includes a modern Android interface, Mozilla GeckoView browsing engine, web search and URL navigation, tab management, download management, user authentication support, Ghost Mode private browsing, and browser settings. PC Mode is temporarily hidden while testing continues.',
  },
  {
    id: 'google-play-beta',
    question: 'Does submitting the beta form automatically grant Google Play access?',
    answer:
      'No. Submitting the Closed Beta application records your interest for manual review. Selected testers are enrolled in Google Play Console Closed Testing and receive official opt-in instructions by email.',
  },
  {
    id: 'technology-stack',
    question: 'What browser engine and stack does VEYRA Browser use?',
    answer:
      'VEYRA Browser v1.0.0 runs on Mozilla GeckoView for Android. The documented engineering direction also covers Kotlin, Jetpack Compose, Material 3, Android Room, DataStore, and Android Credential Manager for upcoming releases.',
  },
  {
    id: 'pc-mode',
    question: 'What happened to PC Mode?',
    answer:
      'PC Mode is temporarily hidden in v1.0.0 while development and testing continue. It has not been permanently removed and may return in a future update after further verification.',
  },
  {
    id: 'license-and-contributing',
    question: 'What is the repository license and how can I follow updates?',
    answer:
      'The VEYRA-Browser-Android repository is publicly viewable on GitHub under a proprietary license (Copyright AURA COMMUNITY ACT, see LICENSE.md). You can track official release notes, documentation, and roadmap milestones on GitHub.',
  },
  {
    id: 'report-security-issue',
    question: 'How do I report a security vulnerability or contact AURA COMMUNITY ACT?',
    answer:
      'Do not post exploitable vulnerability details in public GitHub issues. Follow the private reporting instructions in SECURITY.md or reach AURA COMMUNITY ACT through the Support page and official channels at auracommunityact.me.',
  },
];

export const SUPPORT_CONFIG: SupportConfig = {
  submissionEndpoint: null,
  supportEmail: null,
  developerWebsite: 'https://auracommunityact.me',
  productWebsite: 'https://veyra.auracommunityact.me',
};

/**
 * Account deletion endpoint configuration.
 * Connected to the live production Cloudflare Worker:
 * https://veyra-account-deletion-api.auralearning.workers.dev/api/delete-account
 * Can be overridden at build time via VITE_ACCOUNT_DELETION_ENDPOINT.
 */
const DEFAULT_ACCOUNT_DELETION_ENDPOINT =
  'https://veyra-account-deletion-api.auralearning.workers.dev/api/delete-account';

const rawDeletionEndpoint =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  typeof import.meta.env.VITE_ACCOUNT_DELETION_ENDPOINT === 'string'
    ? import.meta.env.VITE_ACCOUNT_DELETION_ENDPOINT.trim()
    : '';

export const ACCOUNT_DELETION_CONFIG = {
  endpoint: rawDeletionEndpoint.length > 0 ? rawDeletionEndpoint : DEFAULT_ACCOUNT_DELETION_ENDPOINT,
  routePath: '/delete-account/',
  supportContactUrl: 'https://auracommunityact.me',
  securityPolicyUrl: `${REPO_BASE_URL}/blob/main/SECURITY.md`,
  privacyPolicyUrl: `${REPO_BASE_URL}/blob/main/PRIVACY_POLICY.md`,
  retentionSummary:
    'No separate backup archive of deleted user profiles or support messages is kept by this website after deletion completes. Minimal non-identifying server logs or legally required records (such as security/audit logs or payment receipts handled externally by Razorpay/GitHub if you chose to sponsor) may be retained strictly as required by law or those third-party providers.',
} as const;

const rawBetaApiEndpoint =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  typeof import.meta.env.VITE_BETA_API_ENDPOINT === 'string'
    ? import.meta.env.VITE_BETA_API_ENDPOINT.trim().replace(/\/+$/, '')
    : '';

/**
 * Closed Beta Tester Registration & Admin API configuration (origin without trailing slash).
 */
export const CLOSED_BETA_CONFIG = {
  apiEndpoint: rawBetaApiEndpoint,
  isConfigured: rawBetaApiEndpoint.length > 0,
  routePath: '/closed-beta/',
  formRoutePath: '/closed-beta/Form/',
  adminRoutePath: '/admin/beta-testers/',
  googlePlayInviteUrl: 'https://play.google.com/store/apps/details?id=com.veyra.aurastudio',
  googleGroupsUrl: 'https://groups.google.com/g/auracommunityact',
  googleGroupsIconPath: `${normalizedBaseUrl}google-groups-icon.png`,
  successMessage:
    'Your VEYRA Closed Beta application has been submitted successfully. Our team will review your application and contact you if selected.',
} as const;

/**
 * Closed Beta 2027 official schedule (Asia/Kolkata, IST +05:30).
 */
export const CLOSED_BETA_2027_SCHEDULE = {
  title: 'VEYRA Browser Closed Beta 2027',
  timezone: 'Asia/Kolkata',
  registrationOpensLabel: '1 January 2027',
  testingStartsLabel: '1 January 2027',
  testingEndsLabel: '14 February 2027',
  registrationOpensIsoIst: '2027-01-01T00:00:00+05:30',
  testingStartsIsoIst: '2027-01-01T00:00:00+05:30',
  testingEndsIsoIst: '2027-02-14T23:59:59+05:30',
} as const;

export interface LatestUpdateEntry {
  id: string;
  dateLabel: string;
  category: string;
  title: string;
  summary: string;
  status: ProjectStatus;
  href?: string;
  route?: PageRoute;
  ctaLabel: string;
}

/**
 * Verified public announcements and release updates (no internal backend or private notes).
 */
export const LATEST_UPDATES: LatestUpdateEntry[] = [
  {
    id: 'closed-beta-2027-announcement',
    dateLabel: 'Announcement · Dec 2026',
    category: 'Closed Beta',
    title: 'VEYRA Browser Closed Beta 2027 Program Announced',
    summary:
      'Registration and testing open on 1 January 2027 and continue through 14 February 2027 (IST). Limited tester slots are available for Android feedback.',
    status: 'Planned',
    route: 'closed-beta',
    ctaLabel: 'View Closed Beta details',
  },
  {
    id: 'gemma4-ai-model-release',
    dateLabel: 'Dec 16, 2026',
    category: 'AI Development',
    title: 'On-Device AI Release: veyra-ai-gemma4-e2b-v1',
    summary:
      'Published the veyra-ai-gemma4-e2b-v1 release asset supporting VEYRA’s ongoing AI-assisted browsing work.',
    status: 'Beta',
    href: 'https://github.com/AuraCommunityActOfficial/VEYRA-Browser-Android/releases/tag/veyra-ai-gemma4-e2b-v1',
    ctaLabel: 'View release on GitHub',
  },
  {
    id: 'v1-0-0-initial-release',
    dateLabel: 'Dec 11, 2026',
    category: 'Android Release',
    title: 'VEYRA Browser v1.0.0 Initial Release Published',
    summary:
      'Delivered modern Android UI powered by Mozilla GeckoView, web search & URL navigation, multiple tabs, download management, Ghost Mode private browsing, authentication support, and browser settings.',
    status: 'Available',
    href: 'https://github.com/AuraCommunityActOfficial/VEYRA-Browser-Android/releases/tag/v1.0.0',
    ctaLabel: 'Read v1.0.0 release notes',
  },
];

/**
 * Primary top navigation bar links:
 * VEYRA logo | Home · Features · Privacy · Technology · Roadmap · About · Closed Beta | GitHub button
 */
export const NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'technology', label: 'Technology' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'documentation', label: 'Documentation' },
  { id: 'about', label: 'About' },
  { id: 'closed-beta', label: 'Closed Beta' },
];

export const FOOTER_NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'about', label: 'About' },
  { id: 'technology', label: 'Technology' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'documentation', label: 'Documentation' },
  { id: 'privacy-policy', label: 'Privacy Policy' },
  { id: 'terms-of-service', label: 'Terms of Service' },
  { id: 'closed-beta', label: 'Closed Beta' },
  { id: 'download', label: 'Release Status' },
  { id: 'support', label: 'Support' },
];
