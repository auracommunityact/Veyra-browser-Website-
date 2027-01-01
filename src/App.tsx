import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type { PageRoute } from './config/veyraConfig';
import {
  getAppBasePath,
  getRouteBrowserPath,
  resolveLegacyHashRoute,
  resolveRouteFromPathname,
} from './config/seoConfig';
import { applyDocumentSeo } from './utils/seo';
import { Navbar } from './components/Navbar';
import { Footer, type LegalDocType } from './components/Footer';
import { LegalModal } from './components/LegalModal';
import { HomePage } from './pages/HomePage';

// Code-split secondary routes to keep initial homepage bundle lean
const FeaturesPage = lazy(() =>
  import('./pages/FeaturesPage').then((m) => ({ default: m.FeaturesPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage }))
);
const TechnologyPage = lazy(() =>
  import('./pages/TechnologyPage').then((m) => ({ default: m.TechnologyPage }))
);
const RoadmapPage = lazy(() =>
  import('./pages/RoadmapPage').then((m) => ({ default: m.RoadmapPage }))
);
const DownloadPage = lazy(() =>
  import('./pages/DownloadPage').then((m) => ({ default: m.DownloadPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const SupportPage = lazy(() =>
  import('./pages/SupportPage').then((m) => ({ default: m.SupportPage }))
);
const DeleteAccountPage = lazy(() =>
  import('./pages/DeleteAccountPage').then((m) => ({ default: m.DeleteAccountPage }))
);
const ClosedBetaPage = lazy(() =>
  import('./pages/ClosedBetaPage').then((m) => ({ default: m.ClosedBetaPage }))
);
const ClosedBetaFormPage = lazy(() =>
  import('./pages/ClosedBetaFormPage').then((m) => ({ default: m.ClosedBetaFormPage }))
);
const DocumentationPage = lazy(() =>
  import('./pages/DocumentationPage').then((m) => ({ default: m.DocumentationPage }))
);
const AdminBetaTestersPage = lazy(() =>
  import('./pages/AdminBetaTestersPage').then((m) => ({ default: m.AdminBetaTestersPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function readInitialRoute(): PageRoute | 'not-found' {
  if (typeof window === 'undefined') return 'home';
  const appBase = getAppBasePath();

  // Preserve compatibility with legacy hash bookmarks (e.g. /#features -> /features/)
  const legacyHash = resolveLegacyHashRoute(window.location.hash);
  if (legacyHash) {
    const canonicalPath = getRouteBrowserPath(legacyHash);
    if (window.location.pathname !== canonicalPath || window.location.hash) {
      window.history.replaceState(null, '', canonicalPath);
    }
    return legacyHash;
  }

  const resolved = resolveRouteFromPathname(window.location.pathname);

  // Normalize missing trailing slash on valid subroutes (e.g. /roadmap -> /roadmap/)
  if (resolved !== 'not-found') {
    const canonicalPath = getRouteBrowserPath(resolved);
    if (
      window.location.pathname !== canonicalPath &&
      window.location.pathname !== `${appBase}index.html` &&
      window.location.pathname !== '/index.html'
    ) {
      window.history.replaceState(null, '', canonicalPath + window.location.hash);
    }
  }

  return resolved;
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute | 'not-found'>(() =>
    readInitialRoute()
  );
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);
  const [accountDeletedNotice, setAccountDeletedNotice] = useState(false);

  useEffect(() => {
    const handleRouteSync = () => {
      const legacyHash = resolveLegacyHashRoute(window.location.hash);
      if (legacyHash) {
        const canonicalPath = getRouteBrowserPath(legacyHash);
        window.history.replaceState(null, '', canonicalPath);
        setCurrentPage(legacyHash);
      } else {
        setCurrentPage(resolveRouteFromPathname(window.location.pathname));
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('popstate', handleRouteSync);
    window.addEventListener('hashchange', handleRouteSync);
    return () => {
      window.removeEventListener('popstate', handleRouteSync);
      window.removeEventListener('hashchange', handleRouteSync);
    };
  }, []);

  useEffect(() => {
    applyDocumentSeo(currentPage);
  }, [currentPage]);

  const handleNavigate = useCallback((page: PageRoute) => {
    const targetPath = getRouteBrowserPath(page);
    setCurrentPage(page);
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAccountDeleted = useCallback(() => {
    setAccountDeletedNotice(true);
    handleNavigate('home');
  }, [handleNavigate]);

  return (
    <div className="min-h-screen flex flex-col bg-[#080910] text-white veyra-grid-bg">
      <Navbar currentPage={currentPage} onNavigate={handleNavigate} />

      {accountDeletedNotice && (
        <div
          role="status"
          className="bg-[#0B1626] border-b border-[#38E8FF]/35 px-5 sm:px-8 py-3.5"
        >
          <div className="max-w-7xl mx-auto flex items-start sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-white">
              <CheckCircle2 className="w-4 h-4 text-[#38E8FF] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <span>
                Your VEYRA account and associated personal data have been permanently deleted, and
                your session has been signed out.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAccountDeletedNotice(false)}
              aria-label="Dismiss confirmation notice"
              className="text-[#A5A9BC] hover:text-white transition-colors shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <main id="main-content" className="flex-1">
        <div key={currentPage} className="veyra-page-enter">
          <Suspense
            fallback={
              <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24 text-center text-sm text-[#A5A9BC]">
                Loading VEYRA page…
              </div>
            }
          >
            {currentPage === 'home' && <HomePage onNavigate={handleNavigate} />}
            {currentPage === 'features' && <FeaturesPage onNavigate={handleNavigate} />}
            {currentPage === 'privacy' && <PrivacyPage onNavigate={handleNavigate} />}
            {currentPage === 'technology' && <TechnologyPage onNavigate={handleNavigate} />}
            {currentPage === 'roadmap' && <RoadmapPage onNavigate={handleNavigate} />}
            {currentPage === 'download' && <DownloadPage onNavigate={handleNavigate} />}
            {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
            {currentPage === 'support' && <SupportPage onNavigate={handleNavigate} />}
            {currentPage === 'delete-account' && (
              <DeleteAccountPage
                onNavigate={handleNavigate}
                onAccountDeleted={handleAccountDeleted}
              />
            )}
            {currentPage === 'closed-beta' && <ClosedBetaPage onNavigate={handleNavigate} />}
            {currentPage === 'closed-beta-form' && (
              <ClosedBetaFormPage onNavigate={handleNavigate} />
            )}
            {currentPage === 'documentation' && (
              <DocumentationPage docRoute="documentation" onNavigate={handleNavigate} />
            )}
            {currentPage === 'privacy-policy' && (
              <DocumentationPage docRoute="privacy-policy" onNavigate={handleNavigate} />
            )}
            {currentPage === 'terms-of-service' && (
              <DocumentationPage docRoute="terms-of-service" onNavigate={handleNavigate} />
            )}
            {currentPage === 'admin-beta-testers' && (
              <AdminBetaTestersPage onNavigate={handleNavigate} />
            )}
            {currentPage === 'not-found' && <NotFoundPage onNavigate={handleNavigate} />}
          </Suspense>
        </div>
      </main>

      <Footer
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onOpenLegal={(doc) => setLegalDoc(doc)}
      />

      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
}
