import {Download, Moon, Settings2, Sun, WifiOff} from 'lucide-react';
import {useState} from 'react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {getBanglaGreeting} from '../utils/formatters';
import {USER_PROFILE_IMAGE} from '../utils/storage';

interface TopHeaderProps {
  userName: string;
  darkMode: boolean;
  onGoHome: () => void;
  onToggleDarkMode: () => void;
  onOpenSettings: () => void;
}

export function TopHeader({
  userName,
  darkMode,
  onGoHome,
  onToggleDarkMode,
  onOpenSettings,
}: TopHeaderProps) {
  const [imgError, setImgError] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const isOnline = useOnlineStatus();
  const greeting = getBanglaGreeting();

  return (
    <>
      <header className="pt-3 pb-1 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-4">
          {/* Profile Avatar & Brand Identity */}
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-3 text-left min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5D4E] rounded-2xl py-1 pr-2 cursor-pointer"
          >
            <div className="relative h-11 w-11 sm:h-12 sm:w-12 rounded-full overflow-hidden ring-2 ring-[#0B5D4E] dark:ring-emerald-400 shrink-0 bg-[#0B5D4E] flex items-center justify-center shadow-sm">
              {!imgError ? (
                <img
                  src={USER_PROFILE_IMAGE}
                  alt="Maruf Hisab Khata Logo"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <span className="text-white font-bold text-base">M</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {greeting} {userName}
              </p>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap truncate">
                Maruf Hisab Khata
              </h1>
            </div>
          </button>

          {/* Compact Utility Icons Only (No Top Menu Bar) */}
          <div className="flex items-center gap-1.5 shrink-0">
            {!isOnline && (
              <span
                title="অফলাইন মোড সক্রিয় — সকল তথ্য ডিভাইসে সেভ হচ্ছে"
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300 px-2 py-1"
              >
                <WifiOff className="w-4 h-4" />
                <span className="hidden sm:inline">অফলাইন</span>
              </span>
            )}

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                aria-label="অ্যাপ ইনস্টল করুন"
                title="অ্যাপ ইনস্টল করুন"
                className="min-h-[44px] px-3 flex items-center gap-1.5 rounded-2xl text-xs font-semibold text-[#0B5D4E] dark:text-emerald-300 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">ইনস্টল</span>
              </button>
            )}

            {!isInstalled && !isInstallable && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                aria-label="iOS ইনস্টল গাইড"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl text-[#0B5D4E] dark:text-emerald-300 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:bg-emerald-50 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'লাইট মোড' : 'ডার্ক মোড'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="ওয়ালেট, প্রোফাইল ও ব্যাকআপ"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Settings2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl border border-slate-200 dark:border-slate-800">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              iPhone / iPad-এ ইনস্টল করুন
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              ১. Safari ব্রাউজারের নিচে <strong>Share</strong> বাটনে ট্যাপ করুন।
              <br />
              ২. নিচে স্ক্রল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0B5D4E] text-white text-sm font-semibold hover:bg-[#094D40] transition-colors cursor-pointer"
            >
              বুঝেছি
            </button>
          </div>
        </div>
      )}
    </>
  );
}
