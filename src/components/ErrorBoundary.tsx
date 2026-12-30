import React from 'react';
import { AlertTriangle, RotateCw, Home } from 'lucide-react';
import { getAppBasePath } from '../config/seoConfig';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  componentStack: string | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      componentStack: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('[VEYRA Browser Website] Fatal rendering error:', error);
      if (errorInfo.componentStack) {
        console.error('[VEYRA Browser Website] Component stack:', errorInfo.componentStack);
      }
    }
    this.setState({
      componentStack: import.meta.env.DEV ? (errorInfo.componentStack ?? null) : null,
    });
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleResetHome = (): void => {
    window.history.pushState(null, '', getAppBasePath());
    window.dispatchEvent(new PopStateEvent('popstate'));
    this.setState({
      hasError: false,
      error: null,
      componentStack: null,
    });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      const errorMessage = this.state.error?.message || 'An unexpected rendering error occurred.';
      const isDev = import.meta.env.DEV;

      return (
        <div
          role="alert"
          className="min-h-screen w-full bg-[#080910] text-white flex items-center justify-center p-6"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[#10121D] border border-[#38E8FF]/25 p-7 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-rose-300 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-mono text-[#38E8FF]">VEYRA Browser · Recovery View</p>
                <h1 className="font-display text-xl font-bold text-white">
                  Unable to Render Application View
                </h1>
              </div>
            </div>

            <p className="text-sm text-[#A5A9BC] leading-relaxed">
              The interface encountered an unexpected error while loading this view. Please reload
              the page or return to the homepage.
            </p>

            {isDev && (
              <div className="rounded-xl bg-[#080910] border border-white/10 p-4 font-mono text-xs text-rose-200 break-words">
                <p className="font-semibold text-white mb-1">Development Error Details:</p>
                <p>{errorMessage}</p>
                {this.state.componentStack && (
                  <pre className="mt-3 pt-3 border-t border-white/10 text-[11px] text-[#A5A9BC] overflow-x-auto whitespace-pre-wrap">
                    {this.state.componentStack}
                  </pre>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 transition-all"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Reload Page</span>
              </button>
              <button
                type="button"
                onClick={this.handleResetHome}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/15 transition-colors"
              >
                <Home className="w-3.5 h-3.5 text-[#38E8FF]" />
                <span>Return to Home</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
