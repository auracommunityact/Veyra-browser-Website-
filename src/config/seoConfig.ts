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
    title: 'VEYRA Browser – Privacy-Focused Android Browser Project',
    description:
      'VEYRA Browser is an Android browser project by Aura Community ACT, focused on speed, privacy, security, and a seamless browsing experience with Kotlin, Jetpack Compose, and GeckoView.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'VEYRA Browser – Privacy-Focused Android Browser Project',
    ogDescription:
      'Explore VEYRA Browser by Aura Community ACT: planned Android browser features, Kotlin/Jetpack Compose/GeckoView architecture, 5-phase roadmap, and official GitHub repository.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser — Android Browser Project by Aura Community ACT.',
    breadcrumbName: 'Home',
    sourceFile: 'src/pages/HomePage.tsx',
    prerenderHeading: 'VEYRA Browser — Browse Beyond Limits.',
    prerenderSummary:
      'VEYRA Browser is an Android browser project by Aura Community ACT, focused on speed, privacy, security, and a seamless browsing experience. Currently in Phase 0 (documentation and project-planning scaffold).',
    prerenderHighlights: [
      'Planned technology: Kotlin, Jetpack Compose, Material 3, Mozilla GeckoView, Coroutines & Flow, Room, DataStore, Android Credential Manager, and GitHub Actions.',
      '13 planned Android browser features including tabs, private browsing, real favicons, content blocking, download manager, APK hand-off, and WebAuthn/passkeys.',
      'Official GitHub repository: AuraCommunityActOfficial/VEYRA-Browser-Android with ROADMAP.md, architecture docs, and security guidelines.',
    ],
  },
  features: {
    route: 'features',
    path: '/features/',
    canonicalUrl: `${SITE_ORIGIN}/features/`,
    title: 'Planned Features – VEYRA Browser for Android',
    description:
      'Review all 13 planned features for VEYRA Browser on Android: modern interface, tabs, private browsing, favicons, content blocking, download manager, and passkeys.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Planned Features – VEYRA Browser for Android',
    ogDescription:
      'Transparent catalog of all 13 planned VEYRA Browser features synchronized with docs/FEATURES.md in the official Android repository.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Planned Features for Android',
    breadcrumbName: 'Features',
    sourceFile: 'src/pages/FeaturesPage.tsx',
    prerenderHeading: 'Planned Features for VEYRA Browser',
    prerenderSummary:
      'All 13 planned capabilities synchronized directly with docs/FEATURES.md in VEYRA-Browser-Android. Every browser feature is transparently labeled Planned until implemented and verified in Android source code.',
    prerenderHighlights: [
      'Browser experience: modern interface, search & address bar, home page shortcuts, real website favicons, and recently visited websites.',
      'Tabs & privacy: multiple tabs, private browsing isolation, bookmarks & history, and user-controlled content blocking.',
      'Downloads & credentials: download manager, Android progress notifications, safe APK hand-off, and WebAuthn/passkey support.',
    ],
  },
  privacy: {
    route: 'privacy',
    path: '/privacy/',
    canonicalUrl: `${SITE_ORIGIN}/privacy/`,
    title: 'Privacy & Security Architecture – VEYRA Browser',
    description:
      'Read VEYRA Browser privacy principles, user-controlled Android permissions, safe download and APK handling, and passkey security architecture.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Privacy & Security Architecture – VEYRA Browser',
    ogDescription:
      'Transparent privacy principles and threat-aware Android security architecture synchronized with PRIVACY_POLICY.md and SECURITY.md.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Privacy and Security Principles',
    breadcrumbName: 'Privacy',
    sourceFile: 'src/pages/PrivacyPage.tsx',
    prerenderHeading: 'Privacy Principles & Security Architecture',
    prerenderSummary:
      'Synchronized with PRIVACY_POLICY.md, SECURITY.md, and docs/SECURITY_ARCHITECTURE.md: request only needed permissions, never silently change Android Private DNS, never bypass APK confirmation, and never store passkey private keys.',
    prerenderHighlights: [
      'Privacy principles: private browsing does not hide activity from destination websites, ISPs, or network operators.',
      'User-controlled permissions: camera, microphone, location, notifications, and file access requested only when needed.',
      'Safe downloads & passkeys: scoped storage, Android Package Installer hand-off, and Android Credential Manager integration.',
    ],
  },
  technology: {
    route: 'technology',
    path: '/technology/',
    canonicalUrl: `${SITE_ORIGIN}/technology/`,
    title: 'Planned Android Technology Stack – VEYRA Browser',
    description:
      'Explore the planned Android architecture for VEYRA Browser: Kotlin, Jetpack Compose, Material 3, Mozilla GeckoView, Room, DataStore, and Android Credential Manager.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Planned Android Technology Stack – VEYRA Browser',
    ogDescription:
      'Modular Android browser architecture planned with Kotlin, Jetpack Compose, Mozilla GeckoView, Coroutines & Flow, Room, DataStore, and Credential Manager.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Planned Technology Stack',
    breadcrumbName: 'Technology',
    sourceFile: 'src/pages/TechnologyPage.tsx',
    prerenderHeading: 'Planned Android Technology Stack',
    prerenderSummary:
      'Synchronized with README.md and docs/ARCHITECTURE.md in VEYRA-Browser-Android. Dependency versions, SDK levels, and JDK requirements will be pinned when the Android app module is added.',
    prerenderHighlights: [
      'UI & Language: Kotlin, Jetpack Compose, Material 3, and Kotlin Coroutines and Flow.',
      'Engine & Storage: Mozilla GeckoView, Android Room Database, and Android DataStore.',
      'Security & CI: Android Credential Manager (WebAuthn/passkeys) and GitHub Actions.',
    ],
  },
  roadmap: {
    route: 'roadmap',
    path: '/roadmap/',
    canonicalUrl: `${SITE_ORIGIN}/roadmap/`,
    title: 'Development Roadmap – VEYRA Browser for Android',
    description:
      'Follow VEYRA Browser’s 5-phase Android roadmap synchronized with ROADMAP.md: Phase 0 foundation through Phase 4 quality and signed release.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Development Roadmap – VEYRA Browser for Android',
    ogDescription:
      'Phase 0 to Phase 4 Android development roadmap synchronized directly with ROADMAP.md in AuraCommunityActOfficial/VEYRA-Browser-Android.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser 5-Phase Development Roadmap',
    breadcrumbName: 'Roadmap',
    sourceFile: 'src/pages/RoadmapPage.tsx',
    prerenderHeading: 'VEYRA Browser Development Roadmap',
    prerenderSummary:
      'Five-phase development plan synchronized directly with ROADMAP.md. This roadmap describes intended work, not completed functionality.',
    prerenderHighlights: [
      'Phase 0 (In Development): Project foundation — repository and documentation scaffold implemented; Gradle wrapper and baseline CI planned.',
      'Phase 1 & Phase 2 (Planned): Browser foundation with GeckoView & Compose, followed by private browsing isolation and content blocking.',
      'Phase 3 & Phase 4 (Planned): Download queue, notifications, APK hand-off, WebAuthn/passkeys, testing, and signed release pipeline.',
    ],
  },
  about: {
    route: 'about',
    path: '/about/',
    canonicalUrl: `${SITE_ORIGIN}/about/`,
    title: 'About VEYRA Browser & FAQ – Aura Community ACT',
    description:
      'Learn about VEYRA Browser and Aura Community ACT, our honest engineering philosophy, repository documentation, and frequently asked questions.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'About VEYRA Browser & FAQ – Aura Community ACT',
    ogDescription:
      'Official overview of VEYRA Browser and Aura Community ACT, including project status, licensing, documentation links, and FAQ.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'About VEYRA Browser and Aura Community ACT',
    breadcrumbName: 'About',
    sourceFile: 'src/pages/AboutPage.tsx',
    prerenderHeading: 'About VEYRA Browser & Aura Community ACT',
    prerenderSummary:
      'VEYRA Browser is an Android browser project by Aura Community ACT, focused on speed, privacy, security, and a seamless browsing experience.',
    prerenderHighlights: [
      'Maintained by Aura Community ACT with transparent engineering documentation on GitHub.',
      'Clear separation between completed Phase 0 documentation and planned Android browser implementation.',
      'Frequently Asked Questions covering project status, technology stack, privacy principles, licensing, and security reporting.',
    ],
  },
  download: {
    route: 'download',
    path: '/download/',
    canonicalUrl: `${SITE_ORIGIN}/download/`,
    title: 'Project Release Status – VEYRA Browser for Android',
    description:
      'Public APK downloads are currently disabled while VEYRA Browser is in a limited Closed Beta program through Google Play Testing. Apply on the Closed Beta page.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Project Release Status – VEYRA Browser for Android',
    ogDescription:
      'VEYRA Browser is currently available through a limited Closed Beta program via Google Play Testing. Public direct APK downloads are paused.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Android Project Release Status',
    breadcrumbName: 'Release Status',
    sourceFile: 'src/pages/DownloadPage.tsx',
    prerenderHeading: 'Android Release Status & Closed Beta',
    prerenderSummary:
      'Public APK downloads are paused while VEYRA Browser is available through a limited Closed Beta program via Google Play Testing.',
    prerenderHighlights: [
      'Current distribution: Limited Closed Beta testing through Google Play.',
      'Direct public APK download links are disabled during Closed Beta.',
      'Apply on /closed-beta/ to be considered for an invitation.',
    ],
  },
  support: {
    route: 'support',
    path: '/support/',
    canonicalUrl: `${SITE_ORIGIN}/support/`,
    title: 'Contact & Support – VEYRA Browser | Aura Community ACT',
    description:
      'Prepare a bug report, propose a feature, review SECURITY.md guidelines, or connect with Aura Community ACT for VEYRA Browser.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Contact & Support – VEYRA Browser | Aura Community ACT',
    ogDescription:
      'Official support channels, GitHub documentation links, security policy reference, and local report formatter for VEYRA Browser.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Contact and Support by Aura Community ACT',
    breadcrumbName: 'Support',
    sourceFile: 'src/pages/SupportPage.tsx',
    prerenderHeading: 'Reach the VEYRA Project Team',
    prerenderSummary:
      'Prepare a structured bug report, feature proposal, or feedback for Aura Community ACT, or consult CONTRIBUTING.md and SECURITY.md in the official GitHub repository.',
    prerenderHighlights: [
      'Validated Bug Report, Feature Proposal, and General Feedback formatter.',
      'Official GitHub repository links for README, ROADMAP, CONTRIBUTING, and SECURITY.',
    ],
  },
  'delete-account': {
    route: 'delete-account',
    path: '/delete-account/',
    canonicalUrl: `${SITE_ORIGIN}/delete-account/`,
    title: 'Delete Account & Personal Data – VEYRA Browser',
    description:
      'Request permanent deletion of your VEYRA Browser account and associated personal data. Review deletion instructions, data deleted, retention policy, and support contacts.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Delete Account & Personal Data – VEYRA Browser',
    ogDescription:
      'Official VEYRA Browser account deletion page and Google Play data-deletion disclosure by Aura Community ACT.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Account Deletion by Aura Community ACT',
    breadcrumbName: 'Delete Account',
    sourceFile: 'src/pages/DeleteAccountPage.tsx',
    prerenderHeading: 'VEYRA Browser Account Deletion',
    prerenderSummary:
      'Public account deletion instructions, data deletion scope, retention disclosures, and authenticated deletion workflow for VEYRA Browser users.',
    prerenderHighlights: [
      'Verify your identity using Continue with Google (existing Firebase Authentication project).',
      'Review which Firestore collections and Authentication records are permanently removed.',
      'Transparent disclosure of retained legal/payment records and support contact channels.',
    ],
  },
  'closed-beta': {
    route: 'closed-beta',
    path: '/closed-beta/',
    canonicalUrl: `${SITE_ORIGIN}/closed-beta/`,
    title: 'VEYRA Browser – Closed Beta Testing',
    description:
      'Apply to join the limited VEYRA Browser Closed Beta testing program on Android via Google Play. Submitting the application does not guarantee immediate access.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'VEYRA Browser – Closed Beta Testing',
    ogDescription:
      'Apply to test VEYRA Browser on Android through our limited Google Play Closed Beta program.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Closed Beta Testing',
    breadcrumbName: 'Closed Beta',
    sourceFile: 'src/pages/ClosedBetaPage.tsx',
    prerenderHeading: 'VEYRA Browser – Closed Beta Testing',
    prerenderSummary:
      'VEYRA Browser is currently available through a limited Closed Beta program. Submit your Android device details and Gmail address to apply. Selected testers receive Google Play opt-in instructions.',
    prerenderHighlights: [
      'Limited Closed Beta program distributed exclusively through Google Play Testing.',
      'Submitting the application does not automatically grant access.',
      'Gmail addresses are used solely to review applications and manage Google Play testing invitations.',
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
    prerenderSummary: 'Restricted administrator console. Verified admin authentication is required.',
    prerenderHighlights: ['Protected by Firebase Authentication and server-side role verification.'],
  },
};

export const NOT_FOUND_SEO = {
  title: 'Page Not Found (404) – VEYRA Browser',
  description:
    'The page you requested could not be found on the official VEYRA Browser website. Return to the homepage or explore VEYRA Browser documentation.',
  robots: 'noindex, follow',
  ogImage: OG_IMAGE_URL,
  ogImageAlt: 'VEYRA Browser by Aura Community ACT',
} as const;

export const PUBLIC_ROUTES: PageRoute[] = [
  'home',
  'features',
  'privacy',
  'technology',
  'roadmap',
  'about',
  'closed-beta',
  'download',
  'support',
  'delete-account',
];

export function getRoutePath(route: PageRoute): string {
  return ROUTE_SEO[route].path;
}

export function resolveRouteFromPathname(pathname: string): PageRoute | 'not-found' {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase() || '/';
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
      return 'download';
    case '/support':
      return 'support';
    case '/delete-account':
      return 'delete-account';
    case '/closed-beta':
      return 'closed-beta';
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
    raw === 'about' ||
    raw === 'download' ||
    raw === 'support' ||
    raw === 'delete-account' ||
    raw === 'closed-beta' ||
    raw === 'admin/beta-testers'
  ) {
    return raw === 'admin/beta-testers' ? 'admin-beta-testers' : raw;
  }
  return null;
}

/**
 * Builds valid, truthful Schema.org JSON-LD structured data per route.
 * Strictly avoids unverified softwareVersion numbers, prices, ratings, or fake reviews.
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
    '@type': 'SoftwareSourceCode',
    '@id': `${SITE_ORIGIN}/#software`,
    name: BRAND_CONFIG.name,
    targetProduct: {
      '@type': 'SoftwareApplication',
      name: BRAND_CONFIG.name,
      applicationCategory: 'BrowserApplication',
      operatingSystem: BRAND_CONFIG.platform,
    },
    programmingLanguage: 'Kotlin',
    codeRepository: REPOSITORY_CONFIG.url,
    url: `${SITE_ORIGIN}/`,
    description: BRAND_CONFIG.description,
    image: OG_IMAGE_URL,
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
    route === 'roadmap'
  ) {
    graph.push(softwareAppNode);
  }

  if (route !== 'home') {
    const breadcrumbNode = {
      '@type': 'BreadcrumbList',
      '@id': `${meta.canonicalUrl}#breadcrumb`,
      itemListElement: [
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
      ],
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
