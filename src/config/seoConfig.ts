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
    title: 'VEYRA Browser – Fast, Smart & Private Android Web Browser',
    description:
      'Discover VEYRA Browser, an open-source Android web browser by Aura Community ACT built with Kotlin, Jetpack Compose, and GeckoView for smart, modern, privacy-focused browsing.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'VEYRA Browser – Fast, Smart & Private Android Web Browser',
    ogDescription:
      'Discover VEYRA Browser, an open-source Android web browser by Aura Community ACT built with Kotlin, Jetpack Compose, and GeckoView. Explore features and source code on GitHub.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser — Browse Beyond Limits. Android Web Browser by Aura Community ACT.',
    breadcrumbName: 'Home',
    sourceFile: 'src/pages/HomePage.tsx',
    prerenderHeading: 'Browse Beyond Limits.',
    prerenderSummary:
      'Experience a new generation of browsing with VEYRA Browser by Aura Community ACT—an open-source Android web browser built with Kotlin, Jetpack Compose, and GeckoView.',
    prerenderHighlights: [
      'Modern Android browsing interface with website shortcuts, favicon support, and recently visited websites.',
      'Smart Download Manager with real-time progress, Android notifications, and APK/file installation support.',
      'Open Source Development: public repository VEYRA-Browser-Android on GitHub built with Kotlin, Jetpack Compose and GeckoView.',
    ],
  },
  features: {
    route: 'features',
    path: '/features/',
    canonicalUrl: `${SITE_ORIGIN}/features/`,
    title: 'VEYRA Browser Features – Smart Tools, Downloads & Passkeys',
    description:
      'Explore VEYRA Browser features for Android: website favicon support, recently visited sites, smart download manager, real-time progress, passkeys, and privacy roadmap.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'VEYRA Browser Features – Smart Tools, Downloads & Passkeys',
    ogDescription:
      'Explore all VEYRA Browser capabilities for Android, including modern browsing tools, smart download management, passkey support, and transparent roadmap status.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Features for Android by Aura Community ACT',
    breadcrumbName: 'Features',
    sourceFile: 'src/pages/FeaturesPage.tsx',
    prerenderHeading: 'Built for Modern Android Browsing',
    prerenderSummary:
      'Explore every capability engineered into VEYRA Browser—from favicon-rich shortcuts and real-time Android download management to Passkey sign-ins and our transparent development roadmap.',
    prerenderHighlights: [
      'Modern Browsing Experience, Website Favicon Support, Recently Visited Websites, and Fast Browsing Experience.',
      'Smart Download Manager, Real-time Download Progress, Android Download Notifications, and APK & File Installation Support.',
      'Passkey Support, Privacy and Security controls, plus Ad Blocking listed transparently on the development roadmap.',
    ],
  },
  privacy: {
    route: 'privacy',
    path: '/privacy/',
    canonicalUrl: `${SITE_ORIGIN}/privacy/`,
    title: 'Privacy & Security – VEYRA Browser by Aura Community ACT',
    description:
      'Learn how VEYRA Browser handles private browsing, encrypted HTTPS connections, Android Private DNS compatibility, data transparency, and the native ad-blocking roadmap.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Privacy & Security – VEYRA Browser by Aura Community ACT',
    ogDescription:
      'Clear privacy controls and honest security boundaries in VEYRA Browser: private sessions, HTTPS visibility, Private DNS compatibility, and transparent data practices.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Privacy and Security Architecture',
    breadcrumbName: 'Privacy & Security',
    sourceFile: 'src/pages/PrivacyPage.tsx',
    prerenderHeading: 'Clear Privacy Controls & Honest Security Boundaries',
    prerenderSummary:
      'Transparent overview of private browsing, secure HTTPS website connections, Android Private DNS information, user privacy, data transparency, and the ad-blocking roadmap in VEYRA Browser.',
    prerenderHighlights: [
      'Private browsing sessions avoid retaining local history, cookies, and form entries once closed.',
      'Encrypted HTTPS connection visibility and compatibility with Android system Private DNS (DNS-over-TLS).',
      'Honest security boundary: VEYRA Browser does not include a VPN service and does not guarantee complete online anonymity.',
    ],
  },
  download: {
    route: 'download',
    path: '/download/',
    canonicalUrl: `${SITE_ORIGIN}/download/`,
    title: 'Download VEYRA Browser for Android – V1.0 & Release Notes',
    description:
      'Check VEYRA Browser V1.0 Android APK release status, package size details, release timeline, and official update history from Aura Community ACT.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Download VEYRA Browser for Android – V1.0 & Release Notes',
    ogDescription:
      'Official Android distribution center for VEYRA Browser by Aura Community ACT—version V1.0 details, update history, and APK verification information.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Download Center for Android',
    breadcrumbName: 'Download',
    sourceFile: 'src/pages/DownloadPage.tsx',
    prerenderHeading: 'VEYRA Download Center',
    prerenderSummary:
      'Official Android distribution information for VEYRA Browser V1.0 by Aura Community ACT, including package details, Coming Soon release status, and update history.',
    prerenderHighlights: [
      'Platform: Android · Version: V1.0 · Estimated Size: 500 MB to 1 GB · Release Date: Coming Soon.',
      'Minimum Android Version: No requirement.',
      'Official signed APK download link and SHA-256 verification checksum publish here upon release.',
    ],
  },
  about: {
    route: 'about',
    path: '/about/',
    canonicalUrl: `${SITE_ORIGIN}/about/`,
    title: 'About VEYRA Browser & FAQ – Aura Community ACT',
    description:
      'Meet VEYRA Browser by Aura Community ACT. Read our mission, vision, development philosophy, future roadmap, and answers to frequently asked questions.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'About VEYRA Browser & FAQ – Aura Community ACT',
    ogDescription:
      'Making everyday browsing smarter, simpler and more accessible. Learn about Aura Community ACT, the VEYRA roadmap, and frequently asked questions.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'About VEYRA Browser and Aura Community ACT',
    breadcrumbName: 'About',
    sourceFile: 'src/pages/AboutPage.tsx',
    prerenderHeading: 'Making everyday browsing smarter, simpler and more accessible.',
    prerenderSummary:
      'VEYRA Browser is a modern Android web browsing project developed by Aura Community ACT, focused on practical everyday tools, transparent roadmap communication, and user-first design.',
    prerenderHighlights: [
      'Vision & Development Philosophy built around stability, clarity, and honest feature readiness.',
      'Future Roadmap covering core Android browsing, planned native ad blocking, and ongoing refinements.',
      'Frequently Asked Questions covering Android availability, APK downloads, Passkeys, Ad Blocking, and contacting Aura Community ACT.',
    ],
  },
  support: {
    route: 'support',
    path: '/support/',
    canonicalUrl: `${SITE_ORIGIN}/support/`,
    title: 'Contact & Support – VEYRA Browser | Aura Community ACT',
    description:
      'Report a bug, submit a feature request, or send feedback about VEYRA Browser directly to the Aura Community ACT development team.',
    robots: 'index, follow',
    ogType: 'website',
    ogTitle: 'Contact & Support – VEYRA Browser | Aura Community ACT',
    ogDescription:
      'Reach the Aura Community ACT team with bug reports, feature proposals, and feedback for VEYRA Browser on Android.',
    ogImage: OG_IMAGE_URL,
    ogImageAlt: 'VEYRA Browser Contact and Support by Aura Community ACT',
    breadcrumbName: 'Support',
    sourceFile: 'src/pages/SupportPage.tsx',
    prerenderHeading: 'Reach the VEYRA Development Team',
    prerenderSummary:
      'Report a bug, propose a feature, or share general feedback for VEYRA Browser with Aura Community ACT.',
    prerenderHighlights: [
      'Validated Bug Report, Feature Request, and General Feedback forms.',
      'Official web properties: veyra.auracommunityact.me and auracommunityact.me.',
    ],
  },
};

export const NOT_FOUND_SEO = {
  title: 'Page Not Found (404) – VEYRA Browser',
  description:
    'The page you requested could not be found on the official VEYRA Browser website. Return to the homepage or explore VEYRA Browser features and documentation.',
  robots: 'noindex, follow',
  ogImage: OG_IMAGE_URL,
  ogImageAlt: 'VEYRA Browser by Aura Community ACT',
} as const;

export const PUBLIC_ROUTES: PageRoute[] = [
  'home',
  'features',
  'privacy',
  'download',
  'about',
  'support',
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
    case '/download':
      return 'download';
    case '/about':
      return 'about';
    case '/support':
      return 'support';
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
    raw === 'download' ||
    raw === 'about' ||
    raw === 'support'
  ) {
    return raw;
  }
  return null;
}

/**
 * Builds valid, truthful Schema.org JSON-LD structured data per route.
 * Strictly avoids invented prices, ratings, reviews, awards, addresses, or social profiles.
 */
export function buildStructuredDataForRoute(route: PageRoute): Record<string, unknown> {
  const meta = ROUTE_SEO[route];

  const organizationNode = {
    '@type': 'Organization',
    '@id': `${SITE_ORIGIN}/#organization`,
    name: BRAND_CONFIG.developer,
    url: 'https://auracommunityact.me/',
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
    softwareVersion: 'V1.0',
    url: `${SITE_ORIGIN}/`,
    codeRepository: REPOSITORY_CONFIG.url,
    description: ROUTE_SEO.home.description,
    image: OG_IMAGE_URL,
    author: {
      '@id': `${SITE_ORIGIN}/#organization`,
    },
    publisher: {
      '@id': `${SITE_ORIGIN}/#organization`,
    },
  };

  const webPageType = route === 'support' ? 'ContactPage' : route === 'about' ? 'AboutPage' : 'WebPage';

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

  if (route === 'home' || route === 'download' || route === 'features') {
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
