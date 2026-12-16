import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering issue occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Architectural Studio error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full bg-[#0e1116] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#131822] border border-slate-700 rounded-xl p-6 text-center shadow-2xl">
            <h1 className="font-display text-lg font-semibold text-white mb-2">
              3D Studio Recovery
            </h1>
            <p className="text-xs text-slate-300 mb-5 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg cursor-pointer transition-colors"
            >
              Reload 3D Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
