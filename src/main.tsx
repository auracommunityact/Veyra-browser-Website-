import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { FirebaseProvider } from './context/FirebaseContext.tsx';
import './index.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  if (import.meta.env.DEV) {
    console.error('[VEYRA Browser Website] Mount failed: #root element was not found in index.html.');
  }
  const fallback = document.createElement('div');
  fallback.style.cssText =
    'min-height:100vh;background:#080910;color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,sans-serif;text-align:center;';
  fallback.textContent =
    'VEYRA Browser could not initialize because the #root mount container is missing.';
  document.body.appendChild(fallback);
} else {
  createRoot(rootElement).render(
    <StrictMode>
      <ErrorBoundary>
        <FirebaseProvider>
          <App />
        </FirebaseProvider>
      </ErrorBoundary>
    </StrictMode>
  );
}
