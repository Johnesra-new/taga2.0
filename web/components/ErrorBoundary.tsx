"use client";

import React, { Component, ErrorInfo } from "react";
import { RefreshCw, AlertTriangle } from "lucide-react";

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      
      return (
        <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 text-center">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6">
            <AlertTriangle className="w-10 h-10 text-red-400" />
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2 font-poppins">Terjadi Kesalahan</h2>
          <p className="text-sm text-gray-500 max-w-md mb-6">
            Sebagian komponen mengalami gangguan. Sistem tetap berjalan — coba muat ulang bagian ini.
          </p>
          <button
            onClick={this.handleRetry}
            className="px-6 py-3 bg-taniga-emerald text-white rounded-xl font-bold text-sm hover:bg-taniga-pine transition-colors flex items-center gap-2 shadow-lg shadow-taniga-emerald/20"
          >
            <RefreshCw className="w-4 h-4" /> Coba Lagi
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
