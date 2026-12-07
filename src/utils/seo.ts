import {
  BRAND_CONFIG,
  type PageRoute,
} from '../config/veyraConfig';
import {
  NOT_FOUND_SEO,
  ROUTE_SEO,
  buildStructuredDataForRoute,
} from '../config/seoConfig';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string | null): void {
  const existing = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) {
    if (existing) existing.remove();
    return;
  }
  if (existing) {
    existing.setAttribute('href', href);
  } else {
    const link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    link.setAttribute('href', href);
    document.head.appendChild(link);
  }
}

function upsertJsonLd(data: Record<string, unknown> | null): void {
  const existing = document.head.querySelector<HTMLScriptElement>(
    'script[type="application/ld+json"][data-veyra-schema="true"]'
  );
  // Also remove any static unmarked JSON-LD script to avoid duplicate schemas
  document.head
    .querySelectorAll<HTMLScriptElement>('script[type="application/ld+json"]:not([data-veyra-schema="true"])')
    .forEach((node) => node.remove());

  if (!data) {
    if (existing) existing.remove();
    return;
  }

  const serialized = JSON.stringify(data);
  if (existing) {
    existing.textContent = serialized;
  } else {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-veyra-schema', 'true');
    script.textContent = serialized;
    document.head.appendChild(script);
  }
}

export function applyDocumentSeo(route: PageRoute | 'not-found'): void {
  if (typeof document === 'undefined') return;

  if (route === 'not-found') {
    document.title = NOT_FOUND_SEO.title;
    upsertMeta('name', 'description', NOT_FOUND_SEO.description);
    upsertMeta('name', 'robots', NOT_FOUND_SEO.robots);
    upsertCanonical(null);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', BRAND_CONFIG.name);
    upsertMeta('property', 'og:title', NOT_FOUND_SEO.title);
    upsertMeta('property', 'og:description', NOT_FOUND_SEO.description);
    upsertMeta('property', 'og:image', NOT_FOUND_SEO.ogImage);
    upsertMeta('property', 'og:image:alt', NOT_FOUND_SEO.ogImageAlt);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', NOT_FOUND_SEO.title);
    upsertMeta('name', 'twitter:description', NOT_FOUND_SEO.description);
    upsertMeta('name', 'twitter:image', NOT_FOUND_SEO.ogImage);
    upsertMeta('name', 'twitter:image:alt', NOT_FOUND_SEO.ogImageAlt);
    upsertJsonLd(null);
    return;
  }

  const meta = ROUTE_SEO[route];
  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('name', 'robots', meta.robots);
  upsertCanonical(meta.canonicalUrl);

  upsertMeta('property', 'og:type', meta.ogType);
  upsertMeta('property', 'og:site_name', BRAND_CONFIG.name);
  upsertMeta('property', 'og:title', meta.ogTitle);
  upsertMeta('property', 'og:description', meta.ogDescription);
  upsertMeta('property', 'og:url', meta.canonicalUrl);
  upsertMeta('property', 'og:image', meta.ogImage);
  upsertMeta('property', 'og:image:width', '1200');
  upsertMeta('property', 'og:image:height', '630');
  upsertMeta('property', 'og:image:alt', meta.ogImageAlt);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', meta.ogTitle);
  upsertMeta('name', 'twitter:description', meta.ogDescription);
  upsertMeta('name', 'twitter:image', meta.ogImage);
  upsertMeta('name', 'twitter:image:alt', meta.ogImageAlt);

  upsertJsonLd(buildStructuredDataForRoute(route));
}
