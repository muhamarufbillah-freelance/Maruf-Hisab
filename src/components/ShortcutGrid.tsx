import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  HandCoins,
  History,
  Wallet,
} from 'lucide-react';
import {TransactionType} from '../types/ledger';

interface ShortcutGridProps {
  onAddTransaction: (type: TransactionType) => void;
  onOpenHistory: () => void;
  onOpenLoans: () => void;
  onOpenReports: () => void;
  onOpenWallets: () => void;
}

export function ShortcutGrid({
  onAddTransaction,
  onOpenHistory,
  onOpenLoans,
  onOpenReports,
  onOpenWallets,
}: ShortcutGridProps) {
  const shortcuts = [
    {
      id: 'income',
      label: 'আয় যোগ',
      icon: ArrowDownLeft,
      tileBg: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200/70 dark:border-emerald-800/60',
      iconBg: 'bg-emerald-100/90 dark:bg-emerald-900/70 text-emerald-700 dark:text-emerald-300',
      onClick: () => onAddTransaction('income'),
    },
    {
      id: 'expense',
      label: 'ব্যয় / খরচ',
      icon: ArrowUpRight,
      tileBg: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200/70 dark:border-rose-800/60',
      iconBg: 'bg-rose-100/90 dark:bg-rose-900/70 text-rose-700 dark:text-rose-300',
      onClick: () => onAddTransaction('expense'),
    },
    {
      id: 'loan_taken',
      label: 'ঋণ নিন',
      icon: HandCoins,
      tileBg: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200/70 dark:border-amber-800/60',
      iconBg: 'bg-amber-100/90 dark:bg-amber-900/70 text-amber-700 dark:text-amber-300',
      onClick: () => onAddTransaction('loan_taken'),
    },
    {
      id: 'loan_repaid',
      label: 'ঋণ পরিশোধ',
      icon: BadgeCheck,
      tileBg: 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200/70 dark:border-indigo-800/60',
      iconBg: 'bg-indigo-100/90 dark:bg-indigo-900/70 text-indigo-700 dark:text-indigo-300',
      onClick: () => onAddTransaction('loan_repaid'),
    },
    {
      id: 'history',
      label: 'হিস্টোরি',
      icon: History,
      tileBg: 'bg-sky-50 dark:bg-sky-950/40 border-sky-200/70 dark:border-sky-800/60',
      iconBg: 'bg-sky-100/90 dark:bg-sky-900/70 text-sky-700 dark:text-sky-300',
      onClick: onOpenHistory,
    },
    {
      id: 'loans_tab',
      label: 'দেনা-পাওনা',
      icon: Wallet,
      tileBg: 'bg-teal-50 dark:bg-teal-950/40 border-teal-200/70 dark:border-teal-800/60',
      iconBg: 'bg-teal-100/90 dark:bg-teal-900/70 text-teal-700 dark:text-teal-300',
      onClick: onOpenLoans,
    },
    {
      id: 'reports',
      label: 'রিপোর্ট',
      icon: BarChart3,
      tileBg: 'bg-violet-50 dark:bg-violet-950/40 border-violet-200/70 dark:border-violet-800/60',
      iconBg: 'bg-violet-100/90 dark:bg-violet-900/70 text-violet-700 dark:text-violet-300',
      onClick: onOpenReports,
    },
    {
      id: 'wallets',
      label: 'ওয়ালেট ও সেভ',
      icon: Wallet,
      tileBg: 'bg-slate-100 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/60',
      iconBg: 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200',
      onClick: onOpenWallets,
    },
  ];

  return (
    <section aria-label="দ্রুত শর্টকাট বাটন">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          শর্টকাট
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          দ্রুত অ্যাকশন বাটন
        </span>
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
        {shortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`group flex flex-col items-center justify-center gap-2 p-2.5 rounded-2xl border ${item.tileBg} hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer min-h-[82px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5D4E]`}
            >
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.iconBg} transition-transform group-hover:-translate-y-0.5`}
              >
                <Icon className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
