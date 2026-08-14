import React, { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null
    };
    this.handleRetry = this.handleRetry.bind(this);
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  public handleRetry() {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 md:p-10 w-full flex items-center justify-center min-h-[360px]">
          <div className="max-w-md w-full bg-zinc-900/90 border border-orange-500/30 rounded-xl p-6 shadow-2xl backdrop-blur-md text-center">
            <div className="w-12 h-12 rounded-full bg-orange-500/10 border border-orange-500/30 flex items-center justify-center mx-auto mb-4 text-orange-400">
              <AlertTriangle size={24} />
            </div>
            <h3 className="font-mono text-base font-bold text-zinc-100 mb-2">
              {this.props.fallbackTitle || 'HTTP 500: Panel Render Interrupted'}
            </h3>
            <p className="font-mono text-xs text-zinc-400 mb-5 leading-relaxed">
              {this.state.error?.message || 'Data structure unavailable or malformed response encountered. The terminal state has been preserved safely.'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleRetry}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-500 text-zinc-950 font-mono font-bold text-xs hover:bg-orange-400 transition-colors shadow-md shadow-orange-500/20 cursor-pointer"
              >
                <RefreshCw size={14} />
                <span>RETRY INTERCEPT</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
