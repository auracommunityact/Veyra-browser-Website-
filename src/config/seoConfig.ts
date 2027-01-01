import { BRAND_CONFIG, FAQ_ITEMS, REPOSITORY_CONFIG, type PageRoute } from './veyraConfig.ts';

export const SITE_ORIGIN = 'https://veyra.auracommunityact.me';
export const OG_IMAGE_URL = `${SITE_ORIGIN}/veyra-og-image.png`;
export const LOGO_IMAGE_URL = `${SITE_ORIGIN}/veyra-logo-black.svg`;

export interface RouteSeoMetadata {
  route: PageRoute;
  /** Canonical path with consistent trailing slash policy */
  path: string;
  canonicalUrl: string;
  title: string;
  description: string;
  robots: string;
  ogType: 'website' | 'article';
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogImageAlt: string;
  breadcrumbName: string;
  /** Source file used to derive real filesystem lastmod dates during sitemap generation */
  sourceFile: string;
  /** Static semantic HTML rendered inside #root at build time for crawler accessibility */
  prerenderHeading: string;
  prerenderSummary: string;
  prerenderHighlights: string[];
}

export const ROUTE_SEO: Record<PageRoute, RouteSeoMetadata> = {
  home: {
    route: 'home',
    path: '/',
    canonicalUrl: `${SITE_ORIGIN}/`,
    title: 'VEYRA Browser – Fast, Smart & Private',
    description:
      'Discover VEYRA Browser by AURA COMMUNITY ACT. Explore browser features, privacy-focused browsing, VEYRA Search, and join the Closed Beta Testing Program 2027.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'VEYRA Browser – Fast, Smart & Private',
    ogDescription:
      'Discover VEYRA Browser by AURA COMMUNITY ACT. Explore browser features, privacy-focused browsing, VEYRA Search, and join the Closed Beta Testing Program 2027.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser – Fast, Smart & Private Android Browser by AURA COMMUNITY ACT.',
    breadcrumbName: 'Home',
    sourceFile: 'src/pages/HomePage.tsx',
    prerenderHeading: 'VEYRA Browser — Browse Beyond Limits.',
    prerenderSummary:
      'VEYRA Browser is a fast, smart, and privacy-focused Android browser by AURA COMMUNITY ACT, powered by Mozilla GeckoView. v1.0.0 is published and active testing runs through a limited Google Play Closed Beta program.',
    prerenderHighlights: [
      'Verified v1.0.0 release features: modern Android interface, Mozilla GeckoView engine, web search & URL navigation, tab management, download management, Ghost Mode private browsing, authentication support, and browser settings.',
      'Active distribution: limited Google Play Closed Beta testing program. Public direct APK downloads are paused during testing.',
      'Official repository: AuraCommunityActOfficial/VEYRA-Browser-Android with v1.0.0 release notes, SHA-256 verification, ROADMAP.md, and security guidelines.',
    ],
  },
  features: {
    route: 'features',
    path: '/features/',
    canonicalUrl: `${SITE_ORIGIN}/features/`,
    title: 'Features – VEYRA Browser for Android',
    description:
      'Explore verified v1.0.0 features and upcoming capabilities of VEYRA Browser on Android, including Ghost Mode, tabs, search, downloads, and planned passkeys.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Features – VEYRA Browser for Android',
    ogDescription:
      'See which VEYRA Browser features are available in v1.0.0, which are in development, and which remain planned on the Android roadmap.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Features for Android',
    breadcrumbName: 'Features',
    sourceFile: 'src/pages/FeaturesPage.tsx',
    prerenderHeading: 'Features of VEYRA Browser for Android',
    prerenderSummary:
      'Honest feature catalog distinguishing capabilities verified in VEYRA Browser v1.0.0 from work in development and planned future milestones.',
    prerenderHighlights: [
      'Available in v1.0.0: modern browser interface, web search & address bar, multiple browser tabs, Ghost Mode private browsing, and download management.',
      'In development: browser-level content blocking controls and expanded permission management.',
      'Planned: customizable shortcuts, real favicons, expanded bookmarks/history, download progress notifications, safe APK hand-off, and WebAuthn/passkeys.',
    ],
  },
  privacy: {
    route: 'privacy',
    path: '/privacy/',
    canonicalUrl: `${SITE_ORIGIN}/privacy/`,
    title: 'Privacy & Security – VEYRA Browser',
    description:
      'Review VEYRA Browser privacy principles, Ghost Mode boundaries, user-controlled Android permissions, safe download handling, and vulnerability reporting policy.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Privacy & Security – VEYRA Browser',
    ogDescription:
      'Transparent privacy principles and threat-aware Android security boundaries synchronized with PRIVACY_POLICY.md and SECURITY.md.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Privacy and Security Principles',
    breadcrumbName: 'Privacy',
    sourceFile: 'src/pages/PrivacyPage.tsx',
    prerenderHeading: 'Privacy Principles & Security Architecture',
    prerenderSummary:
      'Synchronized with PRIVACY_POLICY.md, SECURITY.md, and docs/SECURITY_ARCHITECTURE.md: Ghost Mode separation, least-privilege permissions, safe download confirmation, and honest privacy boundaries.',
    prerenderHighlights: [
      'Ghost Mode separation: private browsing does not hide activity from destination websites, ISPs, or network operators.',
      'User-controlled permissions: camera, microphone, location, notifications, and file access requested only when needed.',
      'Safe downloads & passkeys: scoped storage, Android Package Installer confirmation, and planned Credential Manager integration.',
    ],
  },
  technology: {
    route: 'technology',
    path: '/technology/',
    canonicalUrl: `${SITE_ORIGIN}/technology/`,
    title: 'Technology Stack – VEYRA Browser for Android',
    description:
      'Learn how VEYRA Browser uses Mozilla GeckoView on Android and its modular engineering direction across Kotlin, Jetpack Compose, Material 3, Room, and DataStore.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Technology Stack – VEYRA Browser for Android',
    ogDescription:
      'Mozilla GeckoView powers VEYRA Browser v1.0.0 alongside a modular Android architecture direction using Kotlin, Jetpack Compose, and Material 3.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Android Technology Stack',
    breadcrumbName: 'Technology',
    sourceFile: 'src/pages/TechnologyPage.tsx',
    prerenderHeading: 'Android Technology Stack',
    prerenderSummary:
      'Mozilla GeckoView is verified in VEYRA Browser v1.0.0. Remaining stack items reflect the documented Android architecture direction synchronized with docs/ARCHITECTURE.md.',
    prerenderHighlights: [
      'Verified engine & CI: Mozilla GeckoView rendering runtime and GitHub Actions automation.',
      'Active Android UI direction: Kotlin, Jetpack Compose, and Material 3.',
      'Planned data & security layers: Coroutines & Flow, Room Database, DataStore, and Android Credential Manager.',
    ],
  },
  roadmap: {
    route: 'roadmap',
    path: '/roadmap/',
    canonicalUrl: `${SITE_ORIGIN}/roadmap/`,
    title: 'Development Roadmap – VEYRA Browser',
    description:
      'Follow VEYRA Browser’s 5-phase Android roadmap from foundation and v1.0.0 release through Google Play Closed Beta testing and public rollout.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Development Roadmap – VEYRA Browser',
    ogDescription:
      'Track completed Phase 0 and v1.0.0 milestones, active Google Play Closed Beta testing, and planned future Android browser updates.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser 5-Phase Development Roadmap',
    breadcrumbName: 'Roadmap',
    sourceFile: 'src/pages/RoadmapPage.tsx',
    prerenderHeading: 'VEYRA Browser Development Roadmap',
    prerenderSummary:
      'Five-phase delivery plan tracking verified v1.0.0 milestones, active Google Play Closed Beta testing, and planned future work.',
    prerenderHighlights: [
      'Phase 0 (Implemented) & Phase 1 (Available): foundation docs, official repository, and v1.0.0 GeckoView browser release.',
      'Phase 2 (In Development): Ghost Mode validation, limited Google Play Closed Beta testing, content blocking, and PC Mode testing.',
      'Phase 3 & Phase 4 (Planned): download notifications, safe APK hand-off, passkeys, compatibility review, and public Google Play rollout.',
    ],
  },
  about: {
    route: 'about',
    path: '/about/',
    canonicalUrl: `${SITE_ORIGIN}/about/`,
    title: 'About VEYRA Browser & FAQ – AURA COMMUNITY ACT',
    description:
      'Learn about VEYRA Browser and AURA COMMUNITY ACT, our v1.0.0 Android release, transparent development philosophy, licensing, and frequently asked questions.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'About VEYRA Browser & FAQ – AURA COMMUNITY ACT',
    ogDescription:
      'Official overview of VEYRA Browser by AURA COMMUNITY ACT, including v1.0.0 status, Closed Beta testing, licensing, and FAQ.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'About VEYRA Browser and AURA COMMUNITY ACT',
    breadcrumbName: 'About',
    sourceFile: 'src/pages/AboutPage.tsx',
    prerenderHeading: 'About VEYRA Browser & AURA COMMUNITY ACT',
    prerenderSummary:
      'VEYRA Browser is a fast, smart, and privacy-focused Android browser developed by AURA COMMUNITY ACT, powered by Mozilla GeckoView and currently open for Google Play Closed Beta applications.',
    prerenderHighlights: [
      'Developed by AURA COMMUNITY ACT with verified v1.0.0 release notes and public documentation on GitHub.',
      'Honest separation between shipped v1.0.0 features, active Closed Beta testing, and planned capabilities.',
      'FAQ covering downloads, Google Play Closed Beta selection, PC Mode status, technology stack, licensing, and security reporting.',
    ],
  },
  download: {
    route: 'download',
    path: '/download/',
    canonicalUrl: `${SITE_ORIGIN}/download/`,
    title: 'Release Status – VEYRA Browser for Android',
    description:
      'Check VEYRA Browser v1.0.2 (versionCode 3) release details and Google Play Closed Beta status. Public direct APK downloads are paused while Closed Beta testing is active.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Release Status – VEYRA Browser for Android',
    ogDescription:
      'VEYRA Browser v1.0.2 (versionCode 3) is currently distributed through a limited Google Play Closed Beta. Review release details and apply to test.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Android Release Status',
    breadcrumbName: 'Release Status',
    sourceFile: 'src/pages/DownloadPage.tsx',
    prerenderHeading: 'Android Release Status & Closed Beta',
    prerenderSummary:
      'VEYRA Browser v1.0.2 (versionCode 3) is distributed through a limited Google Play Closed Beta program while public direct APK downloads are paused.',
    prerenderHighlights: [
      'Current version: v1.0.2 (versionCode 3) · Mozilla GeckoView engine.',
      'Active distribution: Limited Closed Beta testing through Google Play.',
      'Apply on /closed-beta/ to be considered for an opt-in invitation.',
    ],
  },
  support: {
    route: 'support',
    path: '/support/',
    canonicalUrl: `${SITE_ORIGIN}/support/`,
    title: 'Contact & Support – VEYRA Browser',
    description:
      'Submit a bug report, request a feature, share feedback, or review SECURITY.md guidelines to connect with AURA COMMUNITY ACT for VEYRA Browser.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Contact & Support – VEYRA Browser',
    ogDescription:
      'Official support channels, bug report form, feature requests, and security reporting policy for VEYRA Browser.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Contact and Support',
    breadcrumbName: 'Support',
    sourceFile: 'src/pages/SupportPage.tsx',
    prerenderHeading: 'Reach the VEYRA Development Team',
    prerenderSummary:
      'Submit a bug report, feature proposal, or feedback for AURA COMMUNITY ACT, or consult CONTRIBUTING.md and SECURITY.md on GitHub.',
    prerenderHighlights: [
      'Structured Bug Report, Feature Request, and General Feedback submission form.',
      'Official GitHub documentation links for README, ROADMAP, CONTRIBUTING, and SECURITY.',
    ],
  },
  'delete-account': {
    route: 'delete-account',
    path: '/delete-account/',
    canonicalUrl: `${SITE_ORIGIN}/delete-account/`,
    title: 'Delete Account & Personal Data – VEYRA Browser',
    description:
      'Request permanent deletion of your VEYRA Browser account and associated personal data. Review deletion steps, data removed, retention policy, and support contacts.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Delete Account & Personal Data – VEYRA Browser',
    ogDescription:
      'Official VEYRA Browser account deletion page and data-deletion disclosures by AURA COMMUNITY ACT.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Account Deletion by AURA COMMUNITY ACT',
    breadcrumbName: 'Delete Account',
    sourceFile: 'src/pages/DeleteAccountPage.tsx',
    prerenderHeading: 'VEYRA Browser Account Deletion',
    prerenderSummary:
      'Public account deletion instructions, data deletion scope, retention disclosures, and verified deletion workflow for VEYRA Browser users.',
    prerenderHighlights: [
      'Verify your account using Google Sign-In before confirming permanent deletion.',
      'Review which profile, support, and sign-in records are permanently removed.',
      'Transparent disclosure of legal/payment retention rules and manual assistance channels.',
    ],
  },
  'closed-beta': {
    route: 'closed-beta',
    path: '/closed-beta/',
    canonicalUrl: `${SITE_ORIGIN}/closed-beta/`,
    title: 'Closed Beta Testing – VEYRA Browser for Android',
    description:
      'Apply for the limited VEYRA Browser Closed Beta on Android via Google Play Testing. Choose between the beta application form or joining via Google Groups.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Closed Beta Testing – VEYRA Browser for Android',
    ogDescription:
      'Join the limited VEYRA Browser Closed Beta on Android via the application form or our official Google Group.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Closed Beta Testing',
    breadcrumbName: 'Closed Beta',
    sourceFile: 'src/pages/ClosedBetaPage.tsx',
    prerenderHeading: 'VEYRA Browser – Closed Beta Testing',
    prerenderSummary:
      'VEYRA Browser is currently available through a limited Closed Beta program on Android. Apply with the application form or join via our official Google Group.',
    prerenderHighlights: [
      'Limited Closed Beta distributed through Google Play Testing.',
      'Apply with Application on /closed-beta/Form/ or join via Google Groups.',
      'Check application status using your Gmail address and unique reference code on /closed-beta/Form/.',
    ],
  },
  'closed-beta-form': {
    route: 'closed-beta-form',
    path: '/closed-beta/Form/',
    canonicalUrl: `${SITE_ORIGIN}/closed-beta/Form/`,
    title: 'Closed Beta Application Form – VEYRA Browser',
    description:
      'Submit your VEYRA Browser Closed Beta application for Android and check your application status using your Gmail address and reference code.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Closed Beta Application Form – VEYRA Browser',
    ogDescription:
      'Submit your VEYRA Browser Closed Beta application for Android or check your existing application status.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Closed Beta Application Form',
    breadcrumbName: 'Application Form',
    sourceFile: 'src/pages/ClosedBetaFormPage.tsx',
    prerenderHeading: 'Apply for VEYRA Closed Beta',
    prerenderSummary:
      'Submit your Gmail address and Android device details to apply for the VEYRA Browser Closed Beta, or check your existing application status with your reference code.',
    prerenderHighlights: [
      'Complete the Closed Beta application form with your Gmail address and device details.',
      'Submitting the application does not automatically grant Google Play access.',
      'Check your application status anytime using your Gmail address and unique reference code.',
    ],
  },
  documentation: {
    route: 'documentation',
    path: '/documentation/',
    canonicalUrl: `${SITE_ORIGIN}/documentation/`,
    title: 'Documentation – VEYRA Browser',
    description:
      'Official VEYRA Browser product, feature, navigation, and user guide loaded directly from the AURA COMMUNITY ACT GitHub repository.',
    robots: 'index, follow',
    ogType: 'article',
    ogTitle: 'Documentation – VEYRA Browser',
    ogDescription:
      'Official product, feature, navigation, and user guide for VEYRA Browser by AURA COMMUNITY ACT.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Official Documentation',
    breadcrumbName: 'Documentation',
    sourceFile: 'src/pages/DocumentationPage.tsx',
    prerenderHeading: 'VEYRA Browser Documentation',
    prerenderSummary:
      'Official public product, feature, navigation, and user guide for VEYRA Browser by AURA COMMUNITY ACT, dynamically sourced from DOCUMENTATION.md on GitHub.',
    prerenderHighlights: [
      'Complete feature directory covering browsing, tabs, privacy, AI features, and utilities.',
      'UI navigation map, authentication overview, and verified release guidance.',
      'Cross-linked with the official VEYRA Privacy Policy and Terms of Service.',
    ],
  },
  'privacy-policy': {
    route: 'privacy-policy',
    path: '/privacy-policy/',
    canonicalUrl: `${SITE_ORIGIN}/privacy-policy/`,
    title: 'Privacy Policy – VEYRA Browser',
    description:
      'Official VEYRA Browser Privacy Policy covering data collection, local storage, permissions, and privacy disclosures from GitHub.',
    robots: 'index, follow',
    ogType: 'article',
    ogTitle: 'Privacy Policy – VEYRA Browser',
    ogDescription:
      'Read the official VEYRA Browser Privacy Policy sourced directly from PRIVACY_POLICY.md on GitHub.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Official Privacy Policy',
    breadcrumbName: 'Privacy Policy',
    sourceFile: 'src/pages/DocumentationPage.tsx',
    prerenderHeading: 'Privacy Policy — VEYRA Browser',
    prerenderSummary:
      'Official VEYRA Browser Privacy Policy dynamically sourced from PRIVACY_POLICY.md in the AURA COMMUNITY ACT GitHub repository.',
    prerenderHighlights: [
      'Explains information collected, information stored locally on your device, and information not collected.',
      'Covers browsing activity, authentication data, permissions, and third-party websites.',
      'Publicly accessible with direct reference to the official GitHub source document.',
    ],
  },
  'terms-of-service': {
    route: 'terms-of-service',
    path: '/terms-of-service/',
    canonicalUrl: `${SITE_ORIGIN}/terms-of-service/`,
    title: 'Terms of Service – VEYRA Browser',
    description:
      'Official VEYRA Browser Terms of Service outlining acceptable use, accounts, AI notices, subscriptions, and legal terms from GitHub.',
    robots: 'index, follow',
    ogType: 'article',
    ogTitle: 'Terms of Service – VEYRA Browser',
    ogDescription:
      'Read the official VEYRA Browser Terms of Service sourced directly from TERMS_OF_SERVICE.md on GitHub.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Official Terms of Service',
    breadcrumbName: 'Terms of Service',
    sourceFile: 'src/pages/DocumentationPage.tsx',
    prerenderHeading: 'Terms of Service — VEYRA Browser',
    prerenderSummary:
      'Official VEYRA Browser Terms of Service dynamically sourced from TERMS_OF_SERVICE.md in the AURA COMMUNITY ACT GitHub repository.',
    prerenderHighlights: [
      'Covers eligibility, account responsibilities, acceptable use, and prohibited activities.',
      'Includes browser limitations, third-party services, AI disclaimers, and subscription terms.',
      'Publicly accessible with direct reference to the official GitHub source document.',
    ],
  },
  'admin-beta-testers': {
    route: 'admin-beta-testers',
    path: '/admin/beta-testers/',
    canonicalUrl: `${SITE_ORIGIN}/admin/beta-testers/`,
    title: 'Beta Tester Admin Dashboard – VEYRA Browser',
    description: 'Restricted administrator dashboard for managing VEYRA Browser Closed Beta applications.',
    robots: 'noindex, nofollow',
    ogType: 'website',
    ogTitle: 'Beta Tester Admin Dashboard – VEYRA Browser',
    ogDescription: 'Authorized administrator access only.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Admin',
    breadcrumbName: 'Admin Beta Testers',
    sourceFile: 'src/pages/AdminBetaTestersPage.tsx',
    prerenderHeading: 'VEYRA Closed Beta Administration',
    prerenderSummary: 'Restricted administrator console.',
    prerenderHighlights: ['Restricted administrator access only.'],
  },
};

export const NOT_FOUND_SEO = {
  title: 'Page Not Found (404) – VEYRA Browser',
  description:
    'The page you requested could not be found on the official VEYRA Browser website. Return to the homepage or explore VEYRA Browser documentation.',
  robots: 'noindex, follow',
  ogImage: OG_IMAGE_URL,
  ogImageAlt: 'VEYRA Browser by AURA COMMUNITY ACT',
} as const;

/** Publicly indexable routes included in sitemap.xml and build-time HTML generation. */
export const PUBLIC_ROUTES: PageRoute[] = [
  'home',
  'features',
  'privacy',
  'technology',
  'roadmap',
  'documentation',
  'privacy-policy',
  'terms-of-service',
  'about',
  'closed-beta',
  'download',
  'support',
  'delete-account',
];

/** Public routes displayed in site navigation / prerendered nav / 404 links (excludes direct-only /delete-account/). */
export const PUBLIC_NAV_ROUTES: PageRoute[] = PUBLIC_ROUTES.filter(
  (route) => route !== 'delete-account'
);

function getRawBasePath(): string {
  if (
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.BASE_URL === 'string'
  ) {
    return import.meta.env.BASE_URL;
  }
  return '/';
}

export function getAppBasePath(): string {
  const raw = getRawBasePath().trim();
  if (!raw || raw === '/') return '/';
  const withLeading = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

export function withAppBasePath(routePath: string): string {
  const base = getAppBasePath();
  const normalizedRoute = routePath.startsWith('/') ? routePath : `/${routePath}`;
  if (base === '/') return normalizedRoute;
  if (normalizedRoute === '/') return base;
  return `${base}${normalizedRoute.slice(1)}`;
}

export function stripAppBasePath(pathname: string): string {
  const base = getAppBasePath();
  if (base === '/') return pathname || '/';
  const baseNoTrail = base.slice(0, -1);
  if (pathname === baseNoTrail || pathname === base) return '/';
  if (pathname.startsWith(base)) {
    return `/${pathname.slice(base.length)}`;
  }
  const lowerPath = pathname.toLowerCase();
  const lowerBase = base.toLowerCase();
  if (lowerPath === baseNoTrail.toLowerCase() || lowerPath === lowerBase) return '/';
  if (lowerPath.startsWith(lowerBase)) {
    return `/${pathname.slice(base.length)}`;
  }
  return pathname || '/';
}

export function getRoutePath(route: PageRoute): string {
  return ROUTE_SEO[route].path;
}

export function getRouteBrowserPath(route: PageRoute): string {
  return withAppBasePath(ROUTE_SEO[route].path);
}

export function resolveRouteFromPathname(pathname: string): PageRoute | 'not-found' {
  const stripped = stripAppBasePath(pathname);
  const normalized = stripped.replace(/\/+$/, '').toLowerCase() || '/';
  switch (normalized) {
    case '/':
    case '/index.html':
    case '/home':
      return 'home';
    case '/features':
      return 'features';
    case '/privacy':
      return 'privacy';
    case '/technology':
      return 'technology';
    case '/roadmap':
      return 'roadmap';
    case '/about':
      return 'about';
    case '/download':
    case '/release-status':
      return 'download';
    case '/support':
      return 'support';
    case '/delete-account':
      return 'delete-account';
    case '/closed-beta':
      return 'closed-beta';
    case '/closed-beta/form':
      return 'closed-beta-form';
    case '/documentation':
    case '/docs':
      return 'documentation';
    case '/privacy-policy':
      return 'privacy-policy';
    case '/terms-of-service':
    case '/terms':
      return 'terms-of-service';
    case '/admin/beta-testers':
      return 'admin-beta-testers';
    default:
      return 'not-found';
  }
}

export function resolveLegacyHashRoute(hash: string): PageRoute | null {
  const raw = hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  if (
    raw === 'home' ||
    raw === 'features' ||
    raw === 'privacy' ||
    raw === 'technology' ||
    raw === 'roadmap' ||
    raw === 'documentation' ||
    raw === 'privacy-policy' ||
    raw === 'terms-of-service' ||
    raw === 'about' ||
    raw === 'download' ||
    raw === 'support' ||
    raw === 'delete-account' ||
    raw === 'closed-beta' ||
    raw === 'closed-beta/form' ||
    raw === 'admin/beta-testers'
  ) {
    if (raw === 'admin/beta-testers') return 'admin-beta-testers';
    if (raw === 'closed-beta/form') return 'closed-beta-form';
    return raw;
  }
  return null;
}

/**
 * Builds valid, truthful Schema.org JSON-LD structured data per route.
 * Uses only verified v1.0.0 release metadata — no fake ratings, reviews, or Play Store URLs.
 */
export function buildStructuredDataForRoute(route: PageRoute): Record<string, unknown> {
  const meta = ROUTE_SEO[route];

  const organizationNode = {
    '@type': 'Organization',
    '@id': `${SITE_ORIGIN}/#organization`,
    name: BRAND_CONFIG.developer,
    url: 'https://auracommunityact.me/',
    sameAs: [REPOSITORY_CONFIG.organizationUrl],
    logo: {
      '@type': 'ImageObject',
      url: LOGO_IMAGE_URL,
      width: 512,
      height: 512,
    },
  };

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    name: BRAND_CONFIG.name,
    url: `${SITE_ORIGIN}/`,
    description: ROUTE_SEO.home.description,
    publisher: {
      '@id': `${SITE_ORIGIN}/#organization`,
    },
  };

  const softwareAppNode = {
    '@type': 'SoftwareApplication',
    '@id': `${SITE_ORIGIN}/#software`,
    name: BRAND_CONFIG.name,
    applicationCategory: 'BrowserApplication',
    operatingSystem: BRAND_CONFIG.platform,
    softwareVersion: '1.0.2',
    url: `${SITE_ORIGIN}/`,
    description: BRAND_CONFIG.description,
    image: OG_IMAGE_URL,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    codeRepository: REPOSITORY_CONFIG.url,
    license: REPOSITORY_CONFIG.links.license,
    author: {
      '@id': `${SITE_ORIGIN}/#organization`,
    },
    publisher: {
      '@id': `${SITE_ORIGIN}/#organization`,
    },
  };

  const webPageType =
    route === 'support' ? 'ContactPage' : route === 'about' ? 'AboutPage' : 'WebPage';

  const webPageNode: Record<string, unknown> = {
    '@type': webPageType,
    '@id': `${meta.canonicalUrl}#webpage`,
    url: meta.canonicalUrl,
    name: meta.title,
    description: meta.description,
    isPartOf: {
      '@id': `${SITE_ORIGIN}/#website`,
    },
    about: {
      '@id': `${SITE_ORIGIN}/#software`,
    },
  };

  const graph: Record<string, unknown>[] = [organizationNode, websiteNode, webPageNode];

  if (
    route === 'home' ||
    route === 'download' ||
    route === 'features' ||
    route === 'technology' ||
    route === 'roadmap' ||
    route === 'closed-beta' ||
    route === 'closed-beta-form'
  ) {
    graph.push(softwareAppNode);
  }

  if (route !== 'home') {
    const itemListElement =
      route === 'closed-beta-form'
        ? [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: `${SITE_ORIGIN}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Closed Beta',
              item: `${SITE_ORIGIN}/closed-beta/`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: meta.breadcrumbName,
              item: meta.canonicalUrl,
            },
          ]
        : [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: `${SITE_ORIGIN}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: meta.breadcrumbName,
              item: meta.canonicalUrl,
            },
          ];
    const breadcrumbNode = {
      '@type': 'BreadcrumbList',
      '@id': `${meta.canonicalUrl}#breadcrumb`,
      itemListElement,
    };
    webPageNode.breadcrumb = { '@id': `${meta.canonicalUrl}#breadcrumb` };
    graph.push(breadcrumbNode);
  }

  if (route === 'about') {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${meta.canonicalUrl}#faq`,
      mainEntity: FAQ_ITEMS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
