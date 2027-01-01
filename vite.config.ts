import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import {
  NOT_FOUND_SEO,
  PUBLIC_NAV_ROUTES,
  PUBLIC_ROUTES,
  ROUTE_SEO,
  buildStructuredDataForRoute,
  type RouteSeoMetadata,
} from './src/config/seoConfig.ts';
import { BRAND_CONFIG, REPOSITORY_CONFIG, type PageRoute } from './src/config/veyraConfig.ts';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_BASE_PATH = '/';

function normalizeBasePath(raw: string | undefined): string {
  const trimmed = (raw || DEFAULT_BASE_PATH).trim();
  if (!trimmed || trimmed === '/') return '/';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

function withBasePath(routePath: string, basePath: string): string {
  const normalizedRoute = routePath.startsWith('/') ? routePath : `/${routePath}`;
  if (basePath === '/') return normalizedRoute;
  if (normalizedRoute === '/') return basePath;
  return `${basePath}${normalizedRoute.slice(1)}`;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function replaceMetaTag(
  html: string,
  attr: 'name' | 'property',
  key: string,
  value: string
): string {
  const escaped = escapeHtml(value);
  const regex = new RegExp(
    `<meta\\s+${attr}="${key}"\\s+content="[\\s\\S]*?"\\s*/?>`,
    'i'
  );
  const replacement = `<meta ${attr}="${key}" content="${escaped}" />`;
  return regex.test(html) ? html.replace(regex, replacement) : html;
}

function buildPrerenderedRootMarkup(meta: RouteSeoMetadata, basePath: string): string {
  const navLinks = PUBLIC_NAV_ROUTES.map((r) => {
    const item = ROUTE_SEO[r];
    return `<a href="${escapeHtml(withBasePath(item.path, basePath))}">${escapeHtml(item.breadcrumbName)}</a>`;
  }).join(' · ');

  const highlightsHtml = meta.prerenderHighlights
    .map((line) => `<li>${escapeHtml(line)}</li>`)
    .join('');

  const repoSectionHtml =
    meta.route === 'home'
      ? `<section><h2>Official Android Repository &amp; Documentation</h2><p>Explore the VEYRA Browser Android repository, read v1.0.0 release notes and architecture documentation, and follow Closed Beta updates on GitHub. Status: v1.0.0 released; active distribution runs through a limited Google Play Closed Beta program.</p><p>Repository: ${escapeHtml(REPOSITORY_CONFIG.name)} (${escapeHtml(REPOSITORY_CONFIG.branch)}) · Organization: ${escapeHtml(REPOSITORY_CONFIG.organization)} · Platform: ${escapeHtml(REPOSITORY_CONFIG.platform)} · Stack: ${escapeHtml(REPOSITORY_CONFIG.technologySummary)} · License: ${escapeHtml(REPOSITORY_CONFIG.license)}</p><nav aria-label="Official repository links"><a href="${escapeHtml(REPOSITORY_CONFIG.links.repository)}" target="_blank" rel="noopener noreferrer">View on GitHub</a> · <a href="${escapeHtml(REPOSITORY_CONFIG.links.readme)}" target="_blank" rel="noopener noreferrer">README</a> · <a href="${escapeHtml(REPOSITORY_CONFIG.links.roadmap)}" target="_blank" rel="noopener noreferrer">ROADMAP</a> · <a href="${escapeHtml(REPOSITORY_CONFIG.links.changelog)}" target="_blank" rel="noopener noreferrer">CHANGELOG</a> · <a href="${escapeHtml(REPOSITORY_CONFIG.links.privacyPolicy)}" target="_blank" rel="noopener noreferrer">Privacy Policy</a> · <a href="${escapeHtml(REPOSITORY_CONFIG.links.termsOfUse)}" target="_blank" rel="noopener noreferrer">Terms of Use</a> · <a href="${escapeHtml(REPOSITORY_CONFIG.links.security)}" target="_blank" rel="noopener noreferrer">Security</a> · <a href="${escapeHtml(REPOSITORY_CONFIG.links.contributing)}" target="_blank" rel="noopener noreferrer">Contributing</a></nav></section>`
      : '';

  return `<div id="root"><header><a href="${escapeHtml(basePath)}">${escapeHtml(BRAND_CONFIG.name)}</a><nav aria-label="Primary navigation">${navLinks}</nav></header><main><h1>${escapeHtml(meta.prerenderHeading)}</h1><p>${escapeHtml(meta.prerenderSummary)}</p><ul>${highlightsHtml}</ul>${repoSectionHtml}</main><footer><p>${escapeHtml(BRAND_CONFIG.name)} — ${escapeHtml(BRAND_CONFIG.description)} Developed by ${escapeHtml(BRAND_CONFIG.developer)}.</p><a href="${escapeHtml(REPOSITORY_CONFIG.links.repository)}" target="_blank" rel="noopener noreferrer">GitHub: ${escapeHtml(REPOSITORY_CONFIG.name)}</a></footer></div>`;
}

function buildRouteHtml(baseHtml: string, route: PageRoute, basePath: string): string {
  const meta = ROUTE_SEO[route];
  let html = baseHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`);
  html = replaceMetaTag(html, 'name', 'description', meta.description);
  html = replaceMetaTag(html, 'name', 'robots', meta.robots);
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(meta.canonicalUrl)}" />`
  );

  html = replaceMetaTag(html, 'property', 'og:type', meta.ogType);
  html = replaceMetaTag(html, 'property', 'og:title', meta.ogTitle);
  html = replaceMetaTag(html, 'property', 'og:description', meta.ogDescription);
  html = replaceMetaTag(html, 'property', 'og:url', meta.canonicalUrl);
  html = replaceMetaTag(html, 'property', 'og:image', meta.ogImage);
  html = replaceMetaTag(html, 'property', 'og:image:alt', meta.ogImageAlt);

  html = replaceMetaTag(html, 'name', 'twitter:title', meta.ogTitle);
  html = replaceMetaTag(html, 'name', 'twitter:description', meta.ogDescription);
  html = replaceMetaTag(html, 'name', 'twitter:image', meta.ogImage);
  html = replaceMetaTag(html, 'name', 'twitter:image:alt', meta.ogImageAlt);

  const schemaJson = JSON.stringify(buildStructuredDataForRoute(route));
  html = html.replace(
    /<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/i,
    `<script type="application/ld+json" data-veyra-schema="true">${schemaJson}</script>`
  );

  html = html.replace(/<div\s+id="root"><\/div>/i, buildPrerenderedRootMarkup(meta, basePath));
  return html;
}

function buildNotFoundHtml(baseHtml: string, basePath: string): string {
  let html = baseHtml;
  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(NOT_FOUND_SEO.title)}</title>`
  );
  html = replaceMetaTag(html, 'name', 'description', NOT_FOUND_SEO.description);
  html = replaceMetaTag(html, 'name', 'robots', NOT_FOUND_SEO.robots);
  html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>\s*/i, '');
  html = replaceMetaTag(html, 'property', 'og:title', NOT_FOUND_SEO.title);
  html = replaceMetaTag(html, 'property', 'og:description', NOT_FOUND_SEO.description);
  html = html.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>\s*/i, '');
  html = replaceMetaTag(html, 'name', 'twitter:title', NOT_FOUND_SEO.title);
  html = replaceMetaTag(html, 'name', 'twitter:description', NOT_FOUND_SEO.description);
  html = html.replace(/<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/i, '');

  const navLinks = PUBLIC_NAV_ROUTES.map((r) => {
    const item = ROUTE_SEO[r];
    return `<a href="${escapeHtml(withBasePath(item.path, basePath))}">${escapeHtml(item.breadcrumbName)}</a>`;
  }).join(' · ');

  html = html.replace(
    /<div\s+id="root"><\/div>/i,
    `<div id="root"><main><h1>Page Not Found (404)</h1><p>${escapeHtml(NOT_FOUND_SEO.description)}</p><nav aria-label="Available pages">${navLinks}</nav></main></div>`
  );
  return html;
}

function generateSitemapXml(): string {
  const sitemapRoutes: PageRoute[] = PUBLIC_ROUTES.includes('closed-beta-form')
    ? PUBLIC_ROUTES
    : [...PUBLIC_ROUTES, 'closed-beta-form'];
  const entries = sitemapRoutes.map((route) => {
    const meta = ROUTE_SEO[route];
    const sourcePath = path.resolve(rootDir, meta.sourceFile);
    let lastmodTag = '';
    if (fs.existsSync(sourcePath)) {
      const mtimeIso = fs.statSync(sourcePath).mtime.toISOString().slice(0, 10);
      lastmodTag = `\n    <lastmod>${mtimeIso}</lastmod>`;
    }
    return `  <url>\n    <loc>${meta.canonicalUrl}</loc>${lastmodTag}\n  </url>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

export default defineConfig(() => {
  const basePath = normalizeBasePath(process.env.VITE_BASE_PATH);
  return {
    base: basePath,
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: false,
    },
    plugins: [
      react(),
      tailwindcss(),
      // Preserves static assets, CNAME, .nojekyll, and generates per-route SEO HTML + sitemap.xml + 404.html
      {
        name: 'veyra-static-seo-and-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            const entries = fs.readdirSync(srcAssets);
            if (entries.length > 0) {
              fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
            }
          }

          // Preserve GitHub Pages custom domain CNAME and disable Jekyll
          const rootCname = path.resolve(rootDir, 'CNAME');
          const distCname = path.resolve(distDir, 'CNAME');
          if (fs.existsSync(distDir) && fs.existsSync(rootCname)) {
            fs.copyFileSync(rootCname, distCname);
          }
          if (fs.existsSync(distDir)) {
            fs.writeFileSync(path.resolve(distDir, '.nojekyll'), '');
          }

          // Pre-render static HTML per canonical public route + 404.html
          const distIndexPath = path.resolve(distDir, 'index.html');
          if (fs.existsSync(distIndexPath)) {
            const baseHtml = fs.readFileSync(distIndexPath, 'utf8');

            for (const route of PUBLIC_ROUTES) {
              const routeHtml = buildRouteHtml(baseHtml, route, basePath);
              if (route === 'home') {
                fs.writeFileSync(distIndexPath, routeHtml, 'utf8');
              } else {
                const subDir = path.resolve(distDir, route);
                fs.mkdirSync(subDir, { recursive: true });
                fs.writeFileSync(path.resolve(subDir, 'index.html'), routeHtml, 'utf8');
              }
            }

            // Pre-render restricted admin route (excluded from PUBLIC_ROUTES & sitemap.xml, robots=noindex)
            const adminBetaDir = path.resolve(distDir, 'admin', 'beta-testers');
            fs.mkdirSync(adminBetaDir, { recursive: true });
            fs.writeFileSync(
              path.resolve(adminBetaDir, 'index.html'),
              buildRouteHtml(baseHtml, 'admin-beta-testers', basePath),
              'utf8'
            );

            // Pre-render /closed-beta/Form/ (canonical) and /closed-beta/form/ (lowercase alias for case-sensitive hosts)
            const closedBetaFormHtml = buildRouteHtml(baseHtml, 'closed-beta-form', basePath);
            for (const folderName of ['Form', 'form']) {
              const closedBetaFormDir = path.resolve(distDir, 'closed-beta', folderName);
              fs.mkdirSync(closedBetaFormDir, { recursive: true });
              fs.writeFileSync(
                path.resolve(closedBetaFormDir, 'index.html'),
                closedBetaFormHtml,
                'utf8'
              );
            }

            // Generate /release-status/ alias forwarding cleanly to canonical /download/
            const releaseStatusDir = path.resolve(distDir, 'release-status');
            fs.mkdirSync(releaseStatusDir, { recursive: true });
            const downloadMeta = ROUTE_SEO.download;
            const downloadHref = withBasePath('/download/', basePath);
            fs.writeFileSync(
              path.resolve(releaseStatusDir, 'index.html'),
              `<!doctype html><html lang="en"><head><meta charset="UTF-8" /><title>${escapeHtml(downloadMeta.title)}</title><meta name="robots" content="noindex, follow" /><link rel="canonical" href="${escapeHtml(downloadMeta.canonicalUrl)}" /><meta http-equiv="refresh" content="0; url=${escapeHtml(downloadHref)}" /></head><body><p>Redirecting to <a href="${escapeHtml(downloadHref)}">Release Status</a>...</p></body></html>\n`,
              'utf8'
            );

            // Real 404 page served by GitHub Pages with HTTP 404 + noindex
            fs.writeFileSync(
              path.resolve(distDir, '404.html'),
              buildNotFoundHtml(baseHtml, basePath),
              'utf8'
            );
          }

          // Auto-generate XML sitemap from PUBLIC_ROUTES and sync into dist/ + public/
          const sitemapXml = generateSitemapXml();
          fs.writeFileSync(path.resolve(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
          const publicDir = path.resolve(rootDir, 'public');
          if (fs.existsSync(publicDir)) {
            fs.writeFileSync(path.resolve(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
