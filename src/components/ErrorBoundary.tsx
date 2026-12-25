import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Something went wrong.' };
  }

  componentDidCatch(error: Error): void {
    console.error('Application boundary caught error:', error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#E5EAF2] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-[28px] p-8 shadow-[0_18px_48px_-24px_rgba(25,35,55,0.22)] text-center">
            <h1 className="text-xl font-bold text-[#1C1C1E] mb-2">
              Unable to render workspace
            </h1>
            <p className="text-sm text-[#666B73] mb-6 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 rounded-full bg-[#292929] text-white text-sm font-semibold hover:bg-[#1a1a1a] transition-colors cursor-pointer"
            >
              Reload app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
