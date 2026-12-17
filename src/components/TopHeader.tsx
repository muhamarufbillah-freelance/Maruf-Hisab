import React from 'react';
import {Download, Moon, Settings, Sun} from 'lucide-react';
import {DEFAULT_AVATAR_URL, UserProfile} from '../types/ledger';
import {getBanglaGreeting} from '../utils/formatters';

interface TopHeaderProps {
  profile: UserProfile;
  darkMode: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  onToggleDarkMode: () => void;
  onInstallApp: () => void;
  onOpenSettings: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  profile,
  darkMode,
  isInstallable,
  isInstalled,
  onToggleDarkMode,
  onInstallApp,
  onOpenSettings,
}) => {
  return (
    <header className="flex items-center justify-between gap-3 px-4 pb-2 pt-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenSettings}
          className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full ring-2 ring-[#0B5D4E]/25 transition hover:ring-[#0B5D4E] dark:ring-emerald-500/30"
          aria-label="প্রোফাইল ও সেটিংস"
        >
          <img
            src={profile.avatarUrl || DEFAULT_AVATAR_URL}
            alt={profile.name}
            className="h-full w-full object-cover object-top"
          />
        </button>

        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {getBanglaGreeting()}
          </p>
          <h1 className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white">
            Maruf Hisab Khata
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {isInstallable && !isInstalled && (
          <button
            type="button"
            onClick={onInstallApp}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D4E] px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#094c3f]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>ইনস্টল</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'লাইট মোড' : 'ডার্ক মোড'}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-[#141D1A] dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="সেটিংস, পিন ও ব্যাকআপ"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-[#141D1A] dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
