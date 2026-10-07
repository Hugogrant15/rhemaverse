import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  isBroadcastView?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[RhemaVerse ErrorBoundary Caught]:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      // Broadcast screens (Projector, Stage, Lower-third) must stay clean and transparent
      // so we never blast an error screen over camera or live congregation
      if (this.props.isBroadcastView) {
        return (
          <div className="fixed inset-0 bg-transparent flex flex-col items-center justify-end p-6 select-none pointer-events-auto">
            <div className="bg-slate-950/80 border border-slate-800 text-slate-300 rounded-lg px-4 py-2 flex items-center gap-3 backdrop-blur-md shadow-2xl">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <span className="text-xs font-semibold font-mono">
                {this.props.fallbackTitle || 'Broadcast Output'} Stream Recovered
              </span>
              <button
                onClick={this.handleReload}
                className="px-2 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-bold rounded flex items-center gap-1 transition"
              >
                <RefreshCw className="w-3 h-3" />
                Reload
              </button>
            </div>
          </div>
        );
      }

      // Studio Operator View: Clean recovery card
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-950 text-slate-200 min-h-[240px] rounded-xl border border-rose-500/20 m-4">
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider mb-1">
            {this.props.fallbackTitle || 'Component Recovered'}
          </h3>
          <p className="text-xs text-slate-400 max-w-md text-center mb-4">
            An unexpected error occurred in this view. The live broadcast output is protected and remains safe.
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={this.handleReset}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Component
            </button>
            <button
              onClick={this.handleReload}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition shadow"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
