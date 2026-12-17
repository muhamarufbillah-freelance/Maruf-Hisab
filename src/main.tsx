import {Component, ErrorInfo, ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

try {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    registerSW({
      immediate: true,
      onRegisterError() {
        // Ignore service worker registration errors in restricted preview iframes
      },
    });
  }
} catch {
  // Ignore SW init errors
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{children: ReactNode}, ErrorBoundaryState> {
  state: ErrorBoundaryState = {hasError: false};

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Keep UI resilient without crashing
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F4F7F6] p-6 text-center">
          <div className="max-w-sm rounded-3xl bg-white p-6 border border-slate-200 shadow-sm">
            <h1 className="text-lg font-bold text-slate-900">Maruf Hisab Khata</h1>
            <p className="mt-2 text-sm text-slate-600">
              অ্যাপটি রিলোড করতে নিচের বাটনে চাপ দিন—আপনার সব ডাটা নিরাপদে সেভ আছে।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-[#0B5D4E] text-white text-sm font-semibold cursor-pointer"
            >
              পুনরায় চালু করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
