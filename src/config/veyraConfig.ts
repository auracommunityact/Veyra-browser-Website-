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
  | 'admin-beta-testers';

/**
 * Authoritative status taxonomy synchronized with the official
 * AuraCommunityActOfficial/VEYRA-Browser-Android repository.
 */
export type ProjectStatus = 'Planned' | 'In Development' | 'Implemented' | 'Available';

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
  /** Published release tag (e.g. "v1.0.0") */
  currentVersion: string;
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
  tagline: 'Browse Beyond Limits.',
  developer: 'Aura Community ACT',
  productDomain: 'veyra.auracommunityact.me',
  developerDomain: 'auracommunityact.me',
  platform: 'Android',
  category: 'Web Browser',
  description:
    'VEYRA Browser is an Android browser project by Aura Community ACT, focused on speed, privacy, security, and a seamless browsing experience.',
  mission: 'Making everyday browsing smarter, simpler, and more private.',
  projectStatusLabel: 'In Development · Phase 0 (Documentation & Planning Scaffold)',
  copyrightYear: 2026,
} as const;

const REPO_BASE_URL = 'https://github.com/AuraCommunityActOfficial/VEYRA-Browser-Android';

export const REPOSITORY_CONFIG = {
  url: REPO_BASE_URL,
  organizationUrl: 'https://github.com/AuraCommunityActOfficial',
  name: 'VEYRA-Browser-Android',
  branch: 'main',
  organization: 'Aura Community ACT',
  platform: 'Android',
  license: 'Proprietary (Publicly Viewable on GitHub)',
  visibility: 'Public',
  technologySummary: 'Kotlin, Jetpack Compose, Material 3, and Mozilla GeckoView (Planned)',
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
  currentVersion: 'v1.0.0',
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

/**
 * Synchronized directly with CHANGELOG.md in VEYRA-Browser-Android.
 */
export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    id: 'unreleased-scaffold',
    heading: 'Unreleased — Initial Repository Scaffold',
    status: 'Available',
    items: [
      'Created the initial repository documentation scaffold.',
      'Added project overview, architecture, feature, security, download manager, passkey, ad-blocker, UI/UX, and build-planning documents.',
      'Added GitHub issue and pull-request templates, Code of Conduct, Contributing guide, Security policy, and draft Privacy Policy / Terms of Use.',
    ],
  },
];

/**
 * ALL 13 PLANNED FEATURES
 * Synchronized with README.md and docs/FEATURES.md.
 * Every browser feature is truthfully marked "Planned" until implemented and verified in Android source code.
 */
export const VEYRA_FEATURES: VeyraFeature[] = [
  {
    id: 'modern-browser-interface',
    index: '01',
    title: 'Modern Browser Interface',
    description:
      'A clean, distraction-free Material 3 and Jetpack Compose Android interface designed for responsive everyday navigation and light/dark theming.',
    category: 'experience',
    status: 'Planned',
    iconName: 'compass',
  },
  {
    id: 'website-search-address-bar',
    index: '02',
    title: 'Website Search & Address Bar',
    description:
      'Unified search and URL input field with clear page loading progress, offline indicators, invalid URL handling, and readable page error states.',
    category: 'experience',
    status: 'Planned',
    iconName: 'search',
  },
  {
    id: 'home-page-shortcuts',
    index: '03',
    title: 'Home Page & Website Shortcuts',
    description:
      'A focused browser start screen with customizable website shortcuts displaying clear site labels and quick one-tap access.',
    category: 'experience',
    status: 'Planned',
    iconName: 'layout-grid',
  },
  {
    id: 'real-website-favicons',
    index: '04',
    title: 'Real Website Favicons',
    description:
      'Automatic loading and updating of real website favicons across shortcuts, tabs, bookmarks, and recently visited entries, with safe fallbacks when unavailable.',
    category: 'experience',
    status: 'Planned',
    iconName: 'globe',
  },
  {
    id: 'recently-visited-websites',
    index: '05',
    title: 'Recently Visited Websites',
    description:
      'Quickly revisit frequent sites with an organized recently visited section showing page title, domain, and favicon—kept locally on-device.',
    category: 'experience',
    status: 'Planned',
    iconName: 'history',
  },
  {
    id: 'multiple-browser-tabs',
    index: '06',
    title: 'Multiple Browser Tabs',
    description:
      'Create, switch, close, and restore multiple browser tabs with clear tab counts, page identity, and explicit GeckoView session lifecycle management.',
    category: 'tabs',
    status: 'Planned',
    iconName: 'layers',
  },
  {
    id: 'private-browsing',
    index: '07',
    title: 'Private Browsing',
    description:
      'Isolated private tabs with clear visual distinction that do not write to normal browsing history or retain persistent site cookies after closing.',
    category: 'privacy',
    status: 'Planned',
    iconName: 'eye-off',
  },
  {
    id: 'bookmarks-browsing-history',
    index: '08',
    title: 'Bookmarks & Browsing History',
    description:
      'Add, edit, remove, and open bookmarks alongside searchable local browsing history and one-tap controls to clear stored browsing data.',
    category: 'tabs',
    status: 'Planned',
    iconName: 'bookmark',
  },
  {
    id: 'privacy-content-blocking',
    index: '09',
    title: 'Privacy & Content Blocking',
    description:
      'User-controlled browser-level content blocking, per-site permission prompts, and transparent disclosure of protection scope without fake toggles.',
    category: 'privacy',
    status: 'Planned',
    iconName: 'shield-ban',
  },
  {
    id: 'download-manager',
    index: '10',
    title: 'Download Manager',
    description:
      'Dedicated download queue showing filename, source host, progress, and observable states—with cancel, retry, open, share, delete, and supported resume behavior.',
    category: 'downloads',
    status: 'Planned',
    iconName: 'folder-down',
  },
  {
    id: 'download-progress-notifications',
    index: '11',
    title: 'Download Progress Notifications',
    description:
      'Native Android notification tray progress updates and cancellation actions respecting Android notification permissions and background execution rules.',
    category: 'downloads',
    status: 'Planned',
    iconName: 'bell',
  },
  {
    id: 'apk-installation-handoff',
    index: '12',
    title: 'APK Installation Hand-off',
    description:
      'Safe hand-off of downloaded APK files to Android’s official system Package Installer only after explicit user selection—never silently installing packages.',
    category: 'downloads',
    status: 'Planned',
    iconName: 'package',
  },
  {
    id: 'passkey-webauthn-support',
    index: '13',
    title: 'Passkey & WebAuthn Support',
    description:
      'Passwordless WebAuthn/passkey sign-in through supported GeckoView and Android Credential Manager APIs with lifecycle-safe error and cancellation handling.',
    category: 'passkeys',
    status: 'Planned',
    iconName: 'key-round',
  },
];

/**
 * PLANNED TECHNOLOGY STACK
 * Synchronized directly with README.md and docs/ARCHITECTURE.md.
 */
export const TECHNOLOGY_STACK: TechnologyItem[] = [
  {
    id: 'kotlin',
    area: 'Language',
    name: 'Kotlin',
    role: 'Primary Android application language emphasizing type safety, immutable UI state, and clear modular boundaries.',
    status: 'Planned',
    iconName: 'code',
  },
  {
    id: 'jetpack-compose',
    area: 'UI Framework',
    name: 'Jetpack Compose',
    role: 'Declarative Android UI layer for the home screen, address bar, tab switcher, download queue, and settings screens.',
    status: 'Planned',
    iconName: 'layout',
  },
  {
    id: 'material-3',
    area: 'Design System',
    name: 'Material 3',
    role: 'Adaptive Android design components, accessible touch targets, and cohesive dark/light surface styling.',
    status: 'Planned',
    iconName: 'palette',
  },
  {
    id: 'mozilla-geckoview',
    area: 'Browser Engine',
    name: 'Mozilla GeckoView',
    role: 'Dedicated web rendering runtime with explicit session lifecycle, security defaults, navigation delegates, and content-blocking integration.',
    status: 'Planned',
    iconName: 'globe',
  },
  {
    id: 'coroutines-flow',
    area: 'Async & State',
    name: 'Kotlin Coroutines & Flow',
    role: 'Structured concurrency and observable reactive streams separating browser-engine and download state from Compose UI.',
    status: 'Planned',
    iconName: 'workflow',
  },
  {
    id: 'android-room',
    area: 'Local Database',
    name: 'Android Room Database',
    role: 'Structured on-device persistence for bookmarks, browsing history, shortcuts, and download records.',
    status: 'Planned',
    iconName: 'database',
  },
  {
    id: 'android-datastore',
    area: 'Preferences',
    name: 'Android DataStore',
    role: 'Asynchronous, type-safe storage for non-sensitive user preferences and browser configuration settings.',
    status: 'Planned',
    iconName: 'sliders',
  },
  {
    id: 'credential-manager',
    area: 'Credentials',
    name: 'Android Credential Manager',
    role: 'Platform API integration for WebAuthn/passkey sign-in flows without storing private keys or plaintext passwords in app preferences.',
    status: 'Planned',
    iconName: 'key',
  },
  {
    id: 'github-actions',
    area: 'Continuous Integration',
    name: 'GitHub Actions',
    role: 'Automated repository checks today (docs-check workflow) and planned Android Gradle build, lint, and test CI once the app module lands.',
    status: 'In Development',
    iconName: 'git-branch',
  },
];

/**
 * OFFICIAL 5-PHASE DEVELOPMENT ROADMAP
 * Synchronized directly with ROADMAP.md in VEYRA-Browser-Android.
 */
export const ROADMAP_PHASES: RoadmapPhase[] = [
  {
    id: 'phase-0',
    phaseNumber: 'Phase 0',
    title: 'Project foundation',
    summary:
      'Establish the official Android repository, engineering specifications, collaboration workflows, and baseline Gradle project setup.',
    status: 'In Development',
    tasks: [
      { label: 'Create Android repository.', status: 'Implemented' },
      { label: 'Establish project documentation and contribution guidance.', status: 'Implemented' },
      { label: 'Add Android Gradle project and wrapper.', status: 'Planned' },
      { label: 'Add app identity, versioning, and baseline CI.', status: 'Planned' },
      { label: 'Add license/third-party notice review process.', status: 'Planned' },
    ],
  },
  {
    id: 'phase-1',
    phaseNumber: 'Phase 1',
    title: 'Browser foundation',
    summary:
      'Build the core Kotlin and Jetpack Compose shell powered by Mozilla GeckoView with tabs, shortcuts, favicons, bookmarks, and history.',
    status: 'Planned',
    tasks: [
      { label: 'Kotlin application shell and Compose navigation.', status: 'Planned' },
      { label: 'GeckoView integration and browser lifecycle management.', status: 'Planned' },
      { label: 'Search/address bar and page loading/error states.', status: 'Planned' },
      { label: 'Basic tab model and session restoration.', status: 'Planned' },
      { label: 'Home page, shortcuts, and favicon retrieval.', status: 'Planned' },
      { label: 'Bookmarks and browsing history.', status: 'Planned' },
    ],
  },
  {
    id: 'phase-2',
    phaseNumber: 'Phase 2',
    title: 'Privacy and reliability',
    summary:
      'Implement private browsing session isolation, clear data controls, content-blocking architecture, and permission security reviews.',
    status: 'Planned',
    tasks: [
      { label: 'Private browsing session isolation.', status: 'Planned' },
      { label: 'Clear browsing data controls.', status: 'Planned' },
      { label: 'Content-blocking architecture and filter-list governance.', status: 'Planned' },
      { label: 'Permission prompts and site settings.', status: 'Planned' },
      { label: 'Security review of downloads and external intents.', status: 'Planned' },
    ],
  },
  {
    id: 'phase-3',
    phaseNumber: 'Phase 3',
    title: 'Downloads and credentials',
    summary:
      'Deliver observable download queues, Android progress notifications, safe APK installer hand-off, and WebAuthn/passkey flows.',
    status: 'Planned',
    tasks: [
      { label: 'Download queue and progress UI.', status: 'Planned' },
      { label: 'Android notification progress and cancellation.', status: 'Planned' },
      { label: 'Retry/resume where the server and platform support it.', status: 'Planned' },
      { label: 'Safe APK hand-off to Android Package Installer.', status: 'Planned' },
      { label: 'WebAuthn/passkey support and lifecycle testing.', status: 'Planned' },
    ],
  },
  {
    id: 'phase-4',
    phaseNumber: 'Phase 4',
    title: 'Quality and release',
    summary:
      'Complete accessibility, localization, automated and real-device testing, final privacy/terms review, and signed release pipelines.',
    status: 'Planned',
    tasks: [
      { label: 'Accessibility and localization review.', status: 'Planned' },
      { label: 'Automated tests and device compatibility testing.', status: 'Planned' },
      { label: 'Privacy policy and store listing review.', status: 'Planned' },
      { label: 'Signed release pipeline and release checklist.', status: 'Planned' },
    ],
  },
];

/**
 * PRIVACY & SECURITY PRINCIPLES
 * Synchronized with README.md, PRIVACY_POLICY.md, docs/SECURITY_ARCHITECTURE.md,
 * docs/AD_BLOCKER.md, docs/DOWNLOAD_MANAGER.md, and docs/PASSKEY_SUPPORT.md.
 */
export const PRIVACY_PRINCIPLES: PrivacyPrinciple[] = [
  {
    id: 'privacy-principles',
    index: '01',
    title: 'Transparent Privacy Principles',
    summary:
      'Explain privacy-sensitive behavior before enabling it, isolate private browsing sessions from normal history, and document protection scope honestly.',
    details:
      'Private browsing does not hide your activity from destination websites, network operators, employers, schools, or ISPs, and VEYRA never silently changes Android’s device-wide Private DNS setting.',
    status: 'Planned',
  },
  {
    id: 'user-controlled-permissions',
    index: '02',
    title: 'User-Controlled Permissions',
    summary:
      'Request only permissions required for an explicit, user-visible feature—camera, microphone, location, notifications, and file access are asked in context.',
    details:
      'Per-site permission prompts and global site controls are designed in Phase 2 alongside GeckoView permission delegates and clear local browsing data controls.',
    status: 'Planned',
  },
  {
    id: 'safe-download-handling',
    index: '03',
    title: 'Safe Download & APK Handling',
    summary:
      'Sanitize filenames, prevent path traversal, use Android scoped storage, and never bypass Android’s system APK installation confirmation.',
    details:
      'Downloaded files are written safely before finalizing and never trusted by extension alone. Installing an APK always launches Android’s official Package Installer after explicit user selection.',
    status: 'Planned',
  },
  {
    id: 'passkey-security',
    index: '04',
    title: 'Passkey & Credential Security',
    summary:
      'Delegate WebAuthn/passkey sign-ins to supported GeckoView and Android Credential Manager APIs—never storing private keys or plaintext passwords in app preferences.',
    details:
      'Credential callbacks are designed to be lifecycle-safe across screen rotation and process recreation, treating user cancellation as a normal outcome and never logging sensitive credential payloads.',
    status: 'Planned',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'what-is-veyra',
    question: 'What is VEYRA Browser?',
    answer:
      'VEYRA Browser is an Android browser project by Aura Community ACT, focused on speed, privacy, security, and a seamless browsing experience using Kotlin, Jetpack Compose, Material 3, and Mozilla GeckoView.',
  },
  {
    id: 'current-status',
    question: 'Is there an Android APK available to download right now?',
    answer:
      'Public APK downloads are currently disabled while VEYRA Browser is in a limited Closed Beta program. You can apply on the Closed Beta page using your Google Account Gmail address and Android device details. Selected applicants will receive instructions to join testing through Google Play.',
  },
  {
    id: 'planned-vs-implemented',
    question: 'Which features are already implemented versus planned?',
    answer:
      'Right now, the repository documentation, engineering architecture specs, roadmap, security policy, and GitHub collaboration templates are available. All 13 browser features—including GeckoView browsing, tabs, private mode, content blocking, download manager, and passkeys—are clearly labeled Planned until implemented and tested in source code.',
  },
  {
    id: 'technology-stack',
    question: 'What technology stack is planned for VEYRA Browser?',
    answer:
      'The planned Android stack documented in README.md includes Kotlin, Jetpack Compose, Material 3, Mozilla GeckoView, Kotlin Coroutines and Flow, Android Room Database, Android DataStore, Android Credential Manager, and GitHub Actions.',
  },
  {
    id: 'apk-downloads',
    question: 'How does VEYRA plan to handle downloads and APK files?',
    answer:
      'Phase 3 plans a dedicated download manager with observable states, Android notification progress, server-supported resume/retry, filename sanitization, and explicit hand-off to Android’s system Package Installer without ever silently installing APKs.',
  },
  {
    id: 'passkeys',
    question: 'How is Passkey / WebAuthn support planned?',
    answer:
      'Passkey and WebAuthn support is planned for Phase 3 using supported GeckoView and Android Credential Manager APIs. VEYRA will never store passkey private keys or plaintext passwords in app preferences, and will only mark passkeys as implemented after real-device testing passes.',
  },
  {
    id: 'license-and-contributing',
    question: 'What is the repository license and how can I follow or contribute?',
    answer:
      'The VEYRA-Browser-Android repository is publicly viewable on GitHub under a proprietary license (Copyright Aura Community ACT, see LICENSE.md). You can read the documentation, review ROADMAP.md, and follow CONTRIBUTING.md for guidance on proposals and discussions.',
  },
  {
    id: 'report-security-issue',
    question: 'How do I report a security vulnerability or contact Aura Community ACT?',
    answer:
      'Do not post exploitable vulnerability details in public GitHub issues. Follow the private reporting instructions in SECURITY.md or reach Aura Community ACT through the Support page and official channels at auracommunityact.me.',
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

const rawTurnstileSiteKey =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  typeof import.meta.env.VITE_TURNSTILE_SITE_KEY === 'string'
    ? import.meta.env.VITE_TURNSTILE_SITE_KEY.trim()
    : '';

/**
 * Closed Beta Tester Registration & Admin API configuration.
 * Set VITE_BETA_API_ENDPOINT to the deployed `veyra-beta-api` Cloudflare Worker origin
 * (e.g. https://veyra-beta-api.<subdomain>.workers.dev).
 * Never store private email keys or service-account credentials in VITE_* variables.
 */
export const CLOSED_BETA_CONFIG = {
  apiEndpoint: rawBetaApiEndpoint,
  isConfigured: rawBetaApiEndpoint.length > 0,
  turnstileSiteKey: rawTurnstileSiteKey,
  routePath: '/closed-beta/',
  adminRoutePath: '/admin/beta-testers/',
  successMessage:
    'Your VEYRA Closed Beta application has been submitted successfully. Our team will review your application and contact you if selected.',
} as const;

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
  { id: 'about', label: 'About' },
  { id: 'closed-beta', label: 'Closed Beta' },
];

export const FOOTER_NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'technology', label: 'Technology' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'about', label: 'About' },
  { id: 'closed-beta', label: 'Closed Beta' },
  { id: 'download', label: 'Release Status' },
  { id: 'support', label: 'Support' },
];
