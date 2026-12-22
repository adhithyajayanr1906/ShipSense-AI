import React from 'react';
import { ErrorStateIllustration } from './BrandAssets';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected interface error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('ShipSense UI ErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen ss-canvas-bg flex items-center justify-center p-6">
          <div className="ss-card max-w-md w-full p-8 flex flex-col items-center text-center gap-4">
            <ErrorStateIllustration />
            <h1 className="text-lg font-semibold text-slate-100">Something went wrong</h1>
            <p className="text-xs text-slate-400 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="ss-btn-primary px-4 py-2 text-xs font-medium"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
