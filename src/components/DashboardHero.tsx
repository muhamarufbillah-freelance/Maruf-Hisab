import {ChevronDown, Eye, EyeOff, Wallet as WalletIcon} from 'lucide-react';
import {useState} from 'react';
import {DigitLocale, Wallet} from '../types/ledger';
import {formatCount, formatCurrency, formatMonthLabel} from '../utils/formatters';

export interface DashboardMetrics {
  totalBalance: number;
  todayNet: number;
  totalIncome: number;
  totalExpense: number;
  totalLoanTaken: number;
  totalLoanRepaid: number;
  remainingDebt: number;
  totalLoanGiven: number;
  totalLoanCollected: number;
  remainingReceivable: number;
  entryCount: number;
}

interface DashboardHeroProps {
  metrics: DashboardMetrics;
  wallets: Wallet[];
  selectedWalletId: string;
  onSelectWallet: (walletId: string) => void;
  selectedMonth: string;
  availableMonths: string[];
  onSelectMonth: (month: string) => void;
  hideBalances: boolean;
  onToggleHideBalances: () => void;
  digitLocale: DigitLocale;
}

export function DashboardHero({
  metrics,
  wallets,
  selectedWalletId,
  onSelectWallet,
  selectedMonth,
  availableMonths,
  onSelectMonth,
  hideBalances,
  onToggleHideBalances,
  digitLocale,
}: DashboardHeroProps) {
  const [activeSlide, setActiveSlide] = useState<0 | 1>(0);

  const savingsRate =
    metrics.totalIncome > 0
      ? Math.max(
          0,
          Math.round(((metrics.totalIncome - metrics.totalExpense) / metrics.totalIncome) * 100)
        )
      : 0;

  return (
    <section aria-label="হিসাবের মূল ড্যাশবোর্ড">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#07473B] via-[#0B5D4E] to-[#0E7360] text-white p-5 sm:p-7 shadow-lg shadow-emerald-950/15">
        {/* Subtle decorative curved surface swooshes matching reference screenshot */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 w-64 h-64 text-white/[0.06]"
          viewBox="0 0 200 200"
          fill="currentColor"
        >
          <circle cx="120" cy="80" r="95" />
        </svg>
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -left-14 -bottom-16 w-56 h-56 text-black/15"
          viewBox="0 0 200 200"
          fill="currentColor"
        >
          <circle cx="80" cy="120" r="90" />
        </svg>

        <div className="relative z-10">
          {/* Card Top Controls: Wallet Selector + Month Selector + Eye Privacy Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <WalletIcon className="w-3.5 h-3.5 text-emerald-200 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  aria-label="ওয়ালেট নির্বাচন করুন"
                  value={selectedWalletId}
                  onChange={(e) => onSelectWallet(e.target.value)}
                  className="appearance-none bg-white/15 hover:bg-white/20 text-white text-xs sm:text-sm font-medium pl-8 pr-7 py-2 rounded-xl border border-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 transition-colors cursor-pointer"
                >
                  <option value="all" className="text-slate-900">
                    সব ওয়ালেট
                  </option>
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id} className="text-slate-900">
                      {w.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-emerald-100 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  aria-label="মাস নির্বাচন করুন"
                  value={selectedMonth}
                  onChange={(e) => onSelectMonth(e.target.value)}
                  className="appearance-none bg-white/15 hover:bg-white/20 text-white text-xs sm:text-sm font-medium pl-3 pr-7 py-2 rounded-xl border border-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 transition-colors cursor-pointer"
                >
                  <option value="all" className="text-slate-900">
                    সব সময়
                  </option>
                  {availableMonths.map((m) => (
                    <option key={m} value={m} className="text-slate-900">
                      {formatMonthLabel(m, digitLocale)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-emerald-100 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleHideBalances}
              aria-label={hideBalances ? 'হিসাব দেখান' : 'হিসাব লুকান'}
              title={hideBalances ? 'হিসাব দেখান' : 'হিসাব লুকান'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-emerald-50 transition-colors cursor-pointer"
            >
              {hideBalances ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {/* Primary Balance Display */}
          <div className="mt-5">
            <p className="text-xs sm:text-sm text-emerald-100/90 font-medium">
              মোট ব্যালেন্স
            </p>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight tabular-nums text-white">
                {formatCurrency(metrics.totalBalance, digitLocale, {masked: hideBalances})}
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100/90 tabular-nums">
                আজকের হিসাব:{' '}
                <span className="font-semibold text-white">
                  {formatCurrency(metrics.todayNet, digitLocale, {
                    showSign: true,
                    masked: hideBalances,
                  })}
                </span>
              </p>
            </div>
          </div>

          {/* Hairline Divider */}
          <div className="my-5 border-t border-white/15" />

          {/* Slide 0: Core 4 Metrics (আয়, ব্যয়/মোট খরচ, ঋণ, ঋণ পরিশোধ) */}
          {activeSlide === 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5">
              <div>
                <p className="text-xs text-emerald-100/80">আয়</p>
                <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-emerald-200">
                  {formatCurrency(metrics.totalIncome, digitLocale, {masked: hideBalances})}
                </p>
              </div>

              <div>
                <p className="text-xs text-emerald-100/80">মোট খরচ (ব্যয়)</p>
                <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-rose-200">
                  {formatCurrency(metrics.totalExpense, digitLocale, {masked: hideBalances})}
                </p>
              </div>

              <div>
                <p className="text-xs text-emerald-100/80">মোট ঋণ</p>
                <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-amber-200">
                  {formatCurrency(metrics.totalLoanTaken, digitLocale, {masked: hideBalances})}
                </p>
                <p className="text-[11px] text-emerald-100/75 tabular-nums">
                  বাকি:{' '}
                  {formatCurrency(metrics.remainingDebt, digitLocale, {
                    masked: hideBalances,
                  })}
                </p>
              </div>

              <div>
                <p className="text-xs text-emerald-100/80">ঋণ পরিশোধ</p>
                <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-sky-200">
                  {formatCurrency(metrics.totalLoanRepaid, digitLocale, {
                    masked: hideBalances,
                  })}
                </p>
              </div>
            </div>
          ) : (
            /* Slide 1: Detailed Summary */
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5">
              <div>
                <p className="text-xs text-emerald-100/80">বাকি ঋণ (দেনা)</p>
                <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-amber-200">
                  {formatCurrency(metrics.remainingDebt, digitLocale, {
                    masked: hideBalances,
                  })}
                </p>
              </div>

              <div>
                <p className="text-xs text-emerald-100/80">পাওনা (অন্যের কাছে)</p>
                <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-emerald-200">
                  {formatCurrency(metrics.remainingReceivable, digitLocale, {
                    masked: hideBalances,
                  })}
                </p>
              </div>

              <div>
                <p className="text-xs text-emerald-100/80">সঞ্চয় হার</p>
                <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-white">
                  {formatCount(savingsRate, digitLocale)}%
                </p>
              </div>

              <div>
                <p className="text-xs text-emerald-100/80">মোট এন্ট্রি</p>
                <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-white">
                  {formatCount(metrics.entryCount, digitLocale)} টি
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Card Switch Dots matching reference screenshot */}
      <div className="mt-3 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setActiveSlide(0)}
          aria-label="মূল হিসাব সারাংশ"
          className={`h-2 rounded-full transition-all cursor-pointer ${
            activeSlide === 0
              ? 'w-5 bg-[#0B5D4E] dark:bg-emerald-400'
              : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
          }`}
        />
        <button
          type="button"
          onClick={() => setActiveSlide(1)}
          aria-label="দেনা-পাওনা ও সঞ্চয় সারাংশ"
          className={`h-2 rounded-full transition-all cursor-pointer ${
            activeSlide === 1
              ? 'w-5 bg-[#0B5D4E] dark:bg-emerald-400'
              : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
          }`}
        />
      </div>
    </section>
  );
}
