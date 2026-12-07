import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BRAND_CONFIG, type PageRoute } from './config/veyraConfig';
import { Navbar } from './components/Navbar';
import { Footer, type LegalDocType } from './components/Footer';
import { LegalModal } from './components/LegalModal';
import { HomePage } from './pages/HomePage';
import { FeaturesPage } from './pages/FeaturesPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { DownloadPage } from './pages/DownloadPage';
import { AboutPage } from './pages/AboutPage';
import { SupportPage } from './pages/SupportPage';

const VALID_ROUTES: PageRoute[] = ['home', 'features', 'privacy', 'download', 'about', 'support'];

const PAGE_TITLES: Record<PageRoute, string> = {
  home: `${BRAND_CONFIG.name} – ${BRAND_CONFIG.tagline} | Android Web Browser`,
  features: `Features – ${BRAND_CONFIG.name}`,
  privacy: `Privacy & Security – ${BRAND_CONFIG.name}`,
  download: `Download Center – ${BRAND_CONFIG.name}`,
  about: `About & FAQ – ${BRAND_CONFIG.name}`,
  support: `Contact & Support – ${BRAND_CONFIG.name}`,
};

function readRouteFromHash(): PageRoute {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase() as PageRoute;
  return VALID_ROUTES.includes(raw) ? raw : 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>(() => readRouteFromHash());
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);

  useEffect(() => {
    const handleRouteSync = () => {
      setCurrentPage(readRouteFromHash());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', handleRouteSync);
    window.addEventListener('popstate', handleRouteSync);
    return () => {
      window.removeEventListener('hashchange', handleRouteSync);
      window.removeEventListener('popstate', handleRouteSync);
    };
  }, []);

  useEffect(() => {
    document.title = PAGE_TITLES[currentPage];
  }, [currentPage]);

  const handleNavigate = useCallback((page: PageRoute) => {
    setCurrentPage(page);
    const nextHash = page === 'home' ? '#home' : `#${page}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#080910] text-white veyra-grid-bg">
      <Navbar currentPage={currentPage} onNavigate={handleNavigate} />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {currentPage === 'home' && <HomePage onNavigate={handleNavigate} />}
            {currentPage === 'features' && <FeaturesPage onNavigate={handleNavigate} />}
            {currentPage === 'privacy' && <PrivacyPage onNavigate={handleNavigate} />}
            {currentPage === 'download' && <DownloadPage onNavigate={handleNavigate} />}
            {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
            {currentPage === 'support' && <SupportPage />}
          </motion.div>
        </AnimatePresence>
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
