export type TabId = 'home' | 'features' | 'privacy' | 'download';

export type PlatformId = 'windows' | 'macos' | 'android' | 'linux';

export interface BrowserTabItem {
  id: TabId;
  title: string;
  shortTitle: string;
  url: string;
  pathLabel: string;
}

export interface FeatureItem {
  id: string;
  index: string;
  title: string;
  shortDesc: string;
  detail: string;
  category: 'privacy' | 'performance' | 'workspace';
  metric: string;
  keywords: string[];
}

export interface BenchmarkMetric {
  id: string;
  label: string;
  unit: string;
  higherIsBetter: boolean;
  summary: string;
  veyra: number;
  chrome: number;
  traditional: number;
  maxScale: number;
}

export interface DownloadPlatform {
  id: PlatformId;
  name: string;
  arch: string;
  format: string;
  version: string;
  fileSize: string;
  fileName: string;
  sha256: string;
  requirements: string;
  notes: string[];
}

export const HERO_VISUAL_URL = '/src/assets/images/veyra_hero_ambient_1796560999505.jpg';
export const ENGINE_VISUAL_URL = '/src/assets/images/veyra_engine_visual_1796561000558.jpg';

export const BROWSER_TABS: BrowserTabItem[] = [
  {
    id: 'home',
    title: 'Home - Veyra',
    shortTitle: 'Home',
    url: 'https://veyra.browser/welcome',
    pathLabel: 'welcome',
  },
  {
    id: 'features',
    title: 'Features',
    shortTitle: 'Features',
    url: 'https://veyra.browser/features',
    pathLabel: 'features',
  },
  {
    id: 'privacy',
    title: 'Privacy & Speed',
    shortTitle: 'Privacy',
    url: 'https://veyra.browser/privacy-speed',
    pathLabel: 'privacy-speed',
  },
  {
    id: 'download',
    title: 'Download',
    shortTitle: 'Download',
    url: 'https://veyra.browser/download',
    pathLabel: 'download',
  },
];

export const VEYRA_FEATURES: FeatureItem[] = [
  {
    id: 'ad-blocker',
    index: '01',
    title: 'Built-in Ad & Tracker Blocker',
    shortDesc: 'Blocks 99% of intrusive ads, cross-site trackers, and fingerprinting scripts at the network layer.',
    detail: 'Veyra Shield filters third-party ad networks before requests ever leave your device, cutting page weight and stopping behavioral profiling automatically.',
    category: 'privacy',
    metric: '99% ads blocked by default',
    keywords: ['ad', 'ads', 'blocker', 'tracker', 'trackers', 'shield', 'privacy', 'fingerprint', 'clean'],
  },
  {
    id: 'fast-engine',
    index: '02',
    title: 'Ultra-Fast Engine',
    shortDesc: '3x faster page loads with adaptive tab suspension and minimal RAM usage.',
    detail: 'Our streamlined rendering pipeline strips background bloat and aggressively compresses idle tab memory so laptops and phones stay cool and responsive.',
    category: 'performance',
    metric: '3x faster cold loads',
    keywords: ['speed', 'fast', 'engine', 'ram', 'memory', 'lightweight', 'performance', 'battery', 'cpu'],
  },
  {
    id: 'split-screen',
    index: '03',
    title: 'Split-Screen Multitasking & Vertical Tabs',
    shortDesc: 'Tile two live pages side-by-side and organize dozens of tabs in a collapsible vertical rail.',
    detail: 'Compare documentation alongside live apps without juggling OS windows, and switch between horizontal or compact vertical tab strips in one click.',
    category: 'workspace',
    metric: 'Dual-pane native tiling',
    keywords: ['split', 'screen', 'multitasking', 'vertical', 'tabs', 'workspace', 'productivity', 'tile'],
  },
  {
    id: 'ai-offline',
    index: '04',
    title: 'AI Assistant Sidebar & Offline Reading Mode',
    shortDesc: 'Summarize long articles in a private side drawer and archive clean pages for offline reading.',
    detail: 'Extract key points without leaving your current tab, or save distraction-free typography snapshots locally so your reading list works even on flights.',
    category: 'workspace',
    metric: 'Instant local reader archive',
    keywords: ['ai', 'assistant', 'sidebar', 'summary', 'offline', 'reading', 'reader', 'notes', 'articles'],
  },
];

export const BENCHMARK_PROFILES: Record<'10' | '25' | '50', { label: string; metrics: BenchmarkMetric[] }> = {
  '10': {
    label: '10 Open Tabs',
    metrics: [
      {
        id: 'ram',
        label: 'RAM Usage',
        unit: 'MB',
        higherIsBetter: false,
        summary: '64% less memory footprint than traditional multi-process browsers.',
        veyra: 310,
        chrome: 860,
        traditional: 940,
        maxScale: 1050,
      },
      {
        id: 'startup',
        label: 'Cold Startup Speed',
        unit: 'sec',
        higherIsBetter: false,
        summary: 'Launches to an interactive omnibox in under half a second.',
        veyra: 0.38,
        chrome: 1.24,
        traditional: 1.52,
        maxScale: 1.8,
      },
      {
        id: 'trackers',
        label: 'Trackers Blocked Automatically',
        unit: '%',
        higherIsBetter: true,
        summary: 'Measured across the top 1,000 commercial web destinations.',
        veyra: 99.4,
        chrome: 14.0,
        traditional: 26.5,
        maxScale: 100,
      },
    ],
  },
  '25': {
    label: '25 Open Tabs',
    metrics: [
      {
        id: 'ram',
        label: 'RAM Usage',
        unit: 'MB',
        higherIsBetter: false,
        summary: 'Adaptive tab sleeping keeps memory steady as your session grows.',
        veyra: 490,
        chrome: 1620,
        traditional: 1840,
        maxScale: 2000,
      },
      {
        id: 'startup',
        label: 'Session Restore Speed',
        unit: 'sec',
        higherIsBetter: false,
        summary: 'Restores 25 pinned & grouped tabs without locking the UI thread.',
        veyra: 0.56,
        chrome: 1.85,
        traditional: 2.34,
        maxScale: 2.6,
      },
      {
        id: 'trackers',
        label: 'Trackers Blocked Automatically',
        unit: '%',
        higherIsBetter: true,
        summary: 'Network-level blocking prevents script execution across every open tab.',
        veyra: 99.4,
        chrome: 14.0,
        traditional: 26.5,
        maxScale: 100,
      },
    ],
  },
  '50': {
    label: '50 Open Tabs',
    metrics: [
      {
        id: 'ram',
        label: 'RAM Usage',
        unit: 'MB',
        higherIsBetter: false,
        summary: '71% lower memory pressure under heavy research workloads.',
        veyra: 760,
        chrome: 2740,
        traditional: 3120,
        maxScale: 3400,
      },
      {
        id: 'startup',
        label: 'Session Restore Speed',
        unit: 'sec',
        higherIsBetter: false,
        summary: 'Lazy DOM hydration keeps startup crisp even with 50 active workspaces.',
        veyra: 0.79,
        chrome: 2.95,
        traditional: 3.68,
        maxScale: 4.0,
      },
      {
        id: 'trackers',
        label: 'Trackers Blocked Automatically',
        unit: '%',
        higherIsBetter: true,
        summary: 'Consistent 99.4% shield coverage with zero extension overhead.',
        veyra: 99.4,
        chrome: 14.0,
        traditional: 26.5,
        maxScale: 100,
      },
    ],
  },
};

export const SECURITY_GUARANTEES = [
  {
    id: 'zero-data',
    title: 'Zero Data Collection',
    metric: '0 bytes telemetry',
    description:
      'Veyra never logs your browsing history, search queries, or device identifiers. No ad profiling, no hidden analytics pings, and no account required to browse.',
  },
  {
    id: 'e2e-sync',
    title: 'End-to-End Encrypted Sync',
    metric: 'AES-256-GCM local keys',
    description:
      'Sync bookmarks, vertical tab workspaces, and saved offline articles across desktop and mobile using a recovery passphrase that never leaves your devices.',
  },
  {
    id: 'https-everywhere',
    title: 'HTTPS-Everywhere Enforcement',
    metric: 'Strict TLS 1.3 upgrade',
    description:
      'Every navigation automatically upgrades to encrypted HTTPS connections and isolates cookies per site so third-party trackers cannot follow you across tabs.',
  },
];

export const DOWNLOAD_PLATFORMS: DownloadPlatform[] = [
  {
    id: 'windows',
    name: 'Windows',
    arch: '64-bit (x64 & ARM64)',
    format: '.exe Installer',
    version: 'v1.0.0',
    fileSize: '68.4 MB',
    fileName: 'VeyraSetup-1.0.0-x64.exe',
    sha256: '8f4c2b91e7a03d5561c8f9420e7b119d4a26c89e1f03b7c42d9a0e51c6f3b214',
    requirements: 'Windows 10 (1903+) or Windows 11',
    notes: [
      'Hardware-accelerated Mica frame support on Windows 11',
      'Native silent updater with zero background startup services',
    ],
  },
  {
    id: 'macos',
    name: 'macOS',
    arch: 'Apple Silicon & Intel',
    format: '.dmg Universal',
    version: 'v1.0.0',
    fileSize: '74.2 MB',
    fileName: 'Veyra-1.0.0-universal.dmg',
    sha256: '3d91a5e8c40f77b216e904d3a7c8b51f6e2049a1d8c73f5b92a1e40c8d7b63a9',
    requirements: 'macOS 13 Ventura or later',
    notes: [
      'Optimized Metal rendering pipeline for M1, M2, M3, and M4 chips',
      'Full trackpad gesture support for split-screen & history navigation',
    ],
  },
  {
    id: 'android',
    name: 'Android',
    arch: 'ARM64 / Universal APK',
    format: '.apk Signed',
    version: 'v1.0.0',
    fileSize: '42.8 MB',
    fileName: 'Veyra-1.0.0-arm64.apk',
    sha256: 'c72b80f1d94a63e508b127c4e9a6f30d58b41c72e90a6f45d31b8c02a7e59d18',
    requirements: 'Android 10 (API 29) or higher',
    notes: [
      'Bottom-reach omnibox, swipeable tab switcher, and Veyra Shield built in',
      'Offline Reading Mode syncs cleanly over Wi-Fi for mobile commutes',
    ],
  },
  {
    id: 'linux',
    name: 'Linux',
    arch: 'x86_64 & ARM64',
    format: 'AppImage / .deb',
    version: 'v1.0.0',
    fileSize: '64.1 MB',
    fileName: 'Veyra-1.0.0-x86_64.AppImage',
    sha256: '5a19f4c8b20e67d391a845f2c6b0e73d14a92c58f0e3b76d21c84a90f5b3e62c',
    requirements: 'Ubuntu 22.04+, Fedora 39+, Arch, Wayland & X11',
    notes: [
      'Native Wayland fractional scaling and VA-API video decoding',
      'Signed Debian/RPM repository packages included in release archive',
    ],
  },
];

export const RELEASE_NOTES_V1 = [
  {
    category: 'Core Engine',
    text: 'Initial v1.0.0 public release built on the Veyra lightweight multi-tab architecture with adaptive tab hibernation.',
  },
  {
    category: 'Veyra Shield',
    text: 'Bundled zero-config ad, tracker, and canvas fingerprinting protection blocking 99% of intrusive requests.',
  },
  {
    category: 'Workspace',
    text: 'Added native Split-Screen tiling, collapsible Vertical Tabs, AI Assistant Sidebar, and one-click Offline Reading Mode.',
  },
  {
    category: 'Security',
    text: 'Enabled strict HTTPS-Everywhere upgrades, per-site storage partitioning, and end-to-end encrypted sync.',
  },
];

export function detectUserPlatform(): PlatformId {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('android')) return 'android';
  if (ua.includes('mac os') || ua.includes('macintosh')) return 'macos';
  if (ua.includes('linux') && !ua.includes('android')) return 'linux';
  return 'windows';
}

export function getPlatformLabel(id: PlatformId): string {
  switch (id) {
    case 'windows':
      return 'Windows 64-bit';
    case 'macos':
      return 'macOS';
    case 'android':
      return 'Android APK';
    case 'linux':
      return 'Linux';
  }
}
