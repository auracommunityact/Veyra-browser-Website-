export type PageRoute = 'home' | 'features' | 'privacy' | 'download' | 'about' | 'support';

export type FeatureStatus = 'available' | 'in_development' | 'roadmap';

export interface VeyraFeature {
  id: string;
  index: string;
  title: string;
  description: string;
  category: 'browsing' | 'downloads' | 'security';
  status: FeatureStatus;
  statusLabel: string;
  iconName:
    | 'compass'
    | 'globe'
    | 'history'
    | 'folder-down'
    | 'activity'
    | 'bell'
    | 'package'
    | 'key-round'
    | 'shield'
    | 'shield-ban'
    | 'zap';
}

export interface ReleaseConfig {
  /** Set to the official version string (e.g. "1.0.0") once published */
  currentVersion: string | null;
  /** Set to the official signed APK download URL once hosted */
  apkDownloadUrl: string | null;
  /** Set to the exact APK file size (e.g. "44.2 MB") once built */
  fileSize: string | null;
  /** Set to the official release date (e.g. "YYYY-MM-DD") once published */
  releaseDate: string | null;
  /** Set to the minimum supported Android version (e.g. "Android 10 (API 29)+") once finalized */
  minAndroidVersion: string | null;
  /** Optional SHA-256 checksum for APK verification */
  sha256Checksum: string | null;
  /** Short summary shown in Download Center What's New block */
  whatsNewSummary: string[];
}

export interface ReleaseHistoryEntry {
  id: string;
  version: string;
  releaseDate: string;
  isPlaceholder?: boolean;
  newFeatures: string[];
  improvements: string[];
  bugFixes: string[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SupportConfig {
  /**
   * Set to a real backend POST endpoint (e.g. "https://api.auracommunityact.me/veyra/support")
   * to enable direct online form submission. When null, forms validate inputs honestly and
   * offer copy-to-clipboard / email draft options instead of faking submission success.
   */
  submissionEndpoint: string | null;
  /**
   * Optional support email address for mailto fallback. Leave null until configured.
   */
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
  mission: 'Making everyday browsing smarter, simpler and more accessible.',
  copyrightYear: 2026,
} as const;

/**
 * CONFIGURABLE RELEASE INFORMATION
 * Replace null values below with verified production build data before publishing.
 * The UI automatically adapts from clearly marked configuration placeholders to live APK download links.
 */
export const RELEASE_CONFIG: ReleaseConfig = {
  currentVersion: 'V1.0',
  apkDownloadUrl: null,
  fileSize: '500 MB to 1 GB',
  releaseDate: 'Coming Soon',
  minAndroidVersion: 'No requirement',
  sha256Checksum: null,
  whatsNewSummary: [
    'Upcoming V1.0 Android release featuring modern tab navigation, smart download tracking, passkey support, and privacy-focused browsing.',
    'The official APK download link will go live here as soon as the V1.0 release is published.',
  ],
};

/**
 * EXTENSIBLE UPDATE HISTORY
 * Add new objects at the top of this array whenever a new VEYRA Browser build is published.
 */
export const RELEASE_HISTORY: ReleaseHistoryEntry[] = [
  {
    id: 'veyra-v1-0',
    version: 'V1.0',
    releaseDate: 'Coming Soon',
    isPlaceholder: true,
    newFeatures: [
      'Modern Browsing Experience with Website Favicon Support and Recently Visited Websites.',
      'Smart Download Manager with real-time progress, Android notifications, and APK/file installation handoff.',
      'Passkey Support and privacy-focused browsing controls.',
    ],
    improvements: [
      'Streamlined Android UI layout and responsive navigation across mobile screen sizes.',
    ],
    bugFixes: [
      'Pre-release stability checks and community feedback tracking prior to V1.0 launch.',
    ],
  },
];

/**
 * CONFIGURABLE FEATURE CATALOG
 * Toggle `status` between 'available' | 'in_development' | 'roadmap' as capabilities ship.
 */
export const VEYRA_FEATURES: VeyraFeature[] = [
  {
    id: 'modern-browsing',
    index: '01',
    title: 'Modern Browsing Experience',
    description:
      'A clean, futuristic Android interface designed for effortless one-handed navigation, distraction-free reading, and smooth tab transitions.',
    category: 'browsing',
    status: 'available',
    statusLabel: 'Core Feature',
    iconName: 'compass',
  },
  {
    id: 'favicon-support',
    index: '02',
    title: 'Website Favicon Support',
    description:
      'Recognize bookmarks, shortcuts, and open tabs at a glance with automatic high-clarity website favicon loading across the interface.',
    category: 'browsing',
    status: 'available',
    statusLabel: 'Core Feature',
    iconName: 'globe',
  },
  {
    id: 'recently-visited',
    index: '03',
    title: 'Recently Visited Websites',
    description:
      'Return to the pages you use most with an organized Recently Visited shelf right on your start screen—stored locally on your device.',
    category: 'browsing',
    status: 'available',
    statusLabel: 'Core Feature',
    iconName: 'history',
  },
  {
    id: 'smart-download-manager',
    index: '04',
    title: 'Smart Download Manager',
    description:
      'Inspect, organize, pause, resume, and manage saved documents, media, and packages from a dedicated built-in download hub.',
    category: 'downloads',
    status: 'available',
    statusLabel: 'Core Feature',
    iconName: 'folder-down',
  },
  {
    id: 'realtime-download-progress',
    index: '05',
    title: 'Real-time Download Progress',
    description:
      'Track active transfers with clear progress bars, file size visibility, and instant status updates without leaving your active tab.',
    category: 'downloads',
    status: 'available',
    statusLabel: 'Core Feature',
    iconName: 'activity',
  },
  {
    id: 'android-download-notifications',
    index: '06',
    title: 'Android Download Notifications',
    description:
      'Native Android notification tray integration keeps you informed of active and completed downloads even when browsing in another app.',
    category: 'downloads',
    status: 'available',
    statusLabel: 'Core Feature',
    iconName: 'bell',
  },
  {
    id: 'apk-file-installation',
    index: '07',
    title: 'APK and File Installation Support',
    description:
      'Open downloaded files directly from the manager and hand off Android APK packages cleanly to the Android system package installer.',
    category: 'downloads',
    status: 'available',
    statusLabel: 'Core Feature',
    iconName: 'package',
  },
  {
    id: 'passkey-support',
    index: '08',
    title: 'Passkey Support',
    description:
      'Sign in to compatible websites using modern passwordless Passkey standards integrated with Android credential providers.',
    category: 'security',
    status: 'available',
    statusLabel: 'Core Feature',
    iconName: 'key-round',
  },
  {
    id: 'privacy-and-security',
    index: '09',
    title: 'Privacy and Security',
    description:
      'Privacy-conscious browsing defaults, private session mode, HTTPS connection awareness, and clear control over local site data.',
    category: 'security',
    status: 'available',
    statusLabel: 'Core Feature',
    iconName: 'shield',
  },
  {
    id: 'ad-blocking-roadmap',
    index: '10',
    title: 'Ad Blocking',
    description:
      'Planned native content filtering designed to reduce intrusive ads and page clutter directly inside VEYRA. Currently on the active development roadmap.',
    category: 'security',
    status: 'roadmap',
    statusLabel: 'Development Roadmap',
    iconName: 'shield-ban',
  },
  {
    id: 'fast-browsing',
    index: '11',
    title: 'Fast Browsing Experience',
    description:
      'Lightweight mobile layout, responsive controls, and streamlined page rendering focused on everyday speed on Android devices.',
    category: 'browsing',
    status: 'available',
    statusLabel: 'Core Feature',
    iconName: 'zap',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'what-is-veyra',
    question: 'What is VEYRA Browser?',
    answer:
      'VEYRA Browser is a modern Android web browser developed by Aura Community ACT. It focuses on a clean interface, practical download management, passkey compatibility, and privacy-respecting everyday browsing.',
  },
  {
    id: 'available-for-android',
    question: 'Is VEYRA available for Android?',
    answer:
      'VEYRA is built specifically for Android. Official APK release details, supported minimum Android version, and download links are published in the Download Center once configured for each release.',
  },
  {
    id: 'how-to-download',
    question: 'How do I download VEYRA?',
    answer:
      'Visit the Download Center on veyra.auracommunityact.me. Once an official release build is configured and published, the verified Android APK download button, version number, and file details will be active there.',
  },
  {
    id: 'apk-downloads',
    question: 'Does VEYRA support APK downloads?',
    answer:
      'Yes. VEYRA includes a Smart Download Manager with real-time progress tracking, Android notification integration, and direct handoff to Android’s standard installer for downloaded APK files and general file types (subject to your device permissions).',
  },
  {
    id: 'passkeys',
    question: 'Does VEYRA support passkeys?',
    answer:
      'Yes. Passkey support is designed into VEYRA to work with compatible websites and your Android device’s credential manager for passwordless authentication.',
  },
  {
    id: 'ad-blocker',
    question: 'How does its Ad Blocker work?',
    answer:
      'Native ad blocking is currently a planned development roadmap feature and is not yet active in initial builds. Our goal is to introduce transparent, user-controlled filtering once tested and verified for compatibility.',
  },
  {
    id: 'report-bug',
    question: 'How can I report a bug?',
    answer:
      'Open the Contact & Support page and select the Bug Report tab. You can validate and format your device details and reproduction steps directly on the page to submit once an endpoint is connected, or copy the structured report to share with the team.',
  },
  {
    id: 'contact-team',
    question: 'How do I contact the development team?',
    answer:
      'You can reach Aura Community ACT through the Contact & Support page on this website or visit our developer portal at auracommunityact.me for official channels and project updates.',
  },
];

export const SUPPORT_CONFIG: SupportConfig = {
  submissionEndpoint: null,
  supportEmail: null,
  developerWebsite: 'https://auracommunityact.me',
  productWebsite: 'https://veyra.auracommunityact.me',
};

export const REPOSITORY_CONFIG = {
  url: 'https://github.com/AuraCommunityACTOfficial/VEYRA-Browser-Android',
  name: 'VEYRA-Browser-Android',
  organization: 'Aura Community ACT',
  platform: 'Android',
  technology: 'Kotlin, Jetpack Compose and GeckoView',
  visibility: 'Public',
} as const;

export const NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'about', label: 'About' },
  { id: 'support', label: 'Support' },
];

export const FOOTER_NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'download', label: 'Download' },
  { id: 'about', label: 'About' },
  { id: 'support', label: 'Support' },
];
