import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Clock,
  HandCoins,
  ShieldCheck,
} from 'lucide-react';
import {ActiveTab, TransactionType} from '../types/ledger';

interface ShortcutGridProps {
  onQuickAdd: (type: TransactionType) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onOpenSettings: () => void;
}

export const ShortcutGrid: React.FC<ShortcutGridProps> = ({
  onQuickAdd,
  onNavigateTab,
  onOpenSettings,
}) => {
  const shortcuts = [
    {
      label: 'আয় যোগ',
      icon: ArrowDownLeft,
      bg: 'bg-emerald-50 dark:bg-emerald-950/40',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      onClick: () => onQuickAdd('income'),
    },
    {
      label: 'খরচ যোগ',
      icon: ArrowUpRight,
      bg: 'bg-rose-50 dark:bg-rose-950/40',
      iconColor: 'text-rose-600 dark:text-rose-400',
      onClick: () => onQuickAdd('expense'),
    },
    {
      label: 'ঋণ ও ধার',
      icon: HandCoins,
      bg: 'bg-amber-50 dark:bg-amber-950/40',
      iconColor: 'text-amber-600 dark:text-amber-400',
      onClick: () => onNavigateTab('loans'),
    },
    {
      label: 'হিস্টোরি',
      icon: Clock,
      bg: 'bg-sky-50 dark:bg-sky-950/40',
      iconColor: 'text-sky-600 dark:text-sky-400',
      onClick: () => onNavigateTab('history'),
    },
    {
      label: 'রিপোর্ট',
      icon: BarChart3,
      bg: 'bg-indigo-50 dark:bg-indigo-950/40',
      iconColor: 'text-indigo-600 dark:text-indigo-400',
      onClick: () => onNavigateTab('reports'),
    },
    {
      label: 'ডাটা ও পিন',
      icon: ShieldCheck,
      bg: 'bg-teal-50 dark:bg-teal-950/40',
      iconColor: 'text-teal-700 dark:text-teal-400',
      onClick: onOpenSettings,
    },
  ];

  return (
    <section className="space-y-2.5">
      <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">দ্রুত শর্টকাট</h2>
      <div className="grid grid-cols-3 gap-2.5">
        {shortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-2 py-3.5 text-center transition hover:border-slate-300 active:scale-[0.98] dark:border-slate-800 dark:bg-[#141D1A] dark:hover:border-slate-700"
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${item.bg}`}>
                <Icon className={`h-5 w-5 ${item.iconColor}`} />
              </span>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
