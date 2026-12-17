import React, {useState} from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Landmark,
  Wallet as WalletIcon,
} from 'lucide-react';
import {Wallet} from '../types/ledger';
import {formatMonthLabel, formatTaka} from '../utils/formatters';

interface DashboardHeroProps {
  totalBalance: number;
  incomeTotal: number;
  expenseTotal: number;
  loanTakenTotal: number;
  loanRepaidTotal: number;
  loanRemaining: number;
  loanGivenTotal: number;
  loanReceivedTotal: number;
  receivableRemaining: number;
  wallets: Wallet[];
  selectedWalletId: string;
  selectedMonth: string;
  availableMonths: string[];
  hideBalances: boolean;
  numberFormat: 'bn' | 'en';
  onSelectWallet: (walletId: string) => void;
  onSelectMonth: (month: string) => void;
  onToggleHideBalances: () => void;
}

export const DashboardHero: React.FC<DashboardHeroProps> = ({
  totalBalance,
  incomeTotal,
  expenseTotal,
  loanTakenTotal,
  loanRepaidTotal,
  loanRemaining,
  loanGivenTotal,
  loanReceivedTotal,
  receivableRemaining,
  wallets,
  selectedWalletId,
  selectedMonth,
  availableMonths,
  hideBalances,
  numberFormat,
  onSelectWallet,
  onSelectMonth,
  onToggleHideBalances,
}) => {
  const [slide, setSlide] = useState<0 | 1>(0);

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B5D4E] via-[#094C40] to-[#06382F] p-5 text-white shadow-lg">
      {/* Subtle geometric decoration */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/5" />
      <div className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-emerald-300/10" />

      {/* Top filter controls inside card */}
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs backdrop-blur-xs">
            <WalletIcon className="h-3.5 w-3.5 text-emerald-200" />
            <select
              value={selectedWalletId}
              onChange={(e) => onSelectWallet(e.target.value)}
              aria-label="ওয়ালেট নির্বাচন"
              className="bg-transparent text-xs font-semibold text-white outline-none [&>option]:text-slate-900"
            >
              <option value="all">সব ওয়ালেট</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <select
            value={selectedMonth}
            onChange={(e) => onSelectMonth(e.target.value)}
            aria-label="মাস নির্বাচন"
            className="rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white outline-none backdrop-blur-xs [&>option]:text-slate-900"
          >
            <option value="all">সব সময়</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m, numberFormat)}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onToggleHideBalances}
          aria-label={hideBalances ? 'ব্যালেন্স দেখান' : 'ব্যালেন্স লুকান'}
          className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-emerald-100 transition hover:bg-white/20"
        >
          {hideBalances ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      {/* Main Balance */}
      <div className="relative mt-4">
        <p className="text-xs font-medium text-emerald-100/85">মোট ব্যালেন্স</p>
        <p className="font-mono-num mt-0.5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {formatTaka(totalBalance, numberFormat, hideBalances)}
        </p>
      </div>

      {/* Slide Content */}
      {slide === 0 ? (
        <div className="relative mt-5 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-100">
              <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-300" />
              <span>আয়</span>
            </div>
            <p className="font-mono-num mt-1 text-base font-bold text-white">
              {formatTaka(incomeTotal, numberFormat, hideBalances)}
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-rose-100">
              <ArrowUpRight className="h-3.5 w-3.5 text-rose-300" />
              <span>মোট খরচ / ব্যয়</span>
            </div>
            <p className="font-mono-num mt-1 text-base font-bold text-white">
              {formatTaka(expenseTotal, numberFormat, hideBalances)}
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
            <div className="flex items-center justify-between text-[11px] font-medium text-amber-100">
              <span>মোট ঋণ</span>
              <span className="text-[10px] text-amber-200/90">
                বাকি {formatTaka(loanRemaining, numberFormat, hideBalances)}
              </span>
            </div>
            <p className="font-mono-num mt-1 text-base font-bold text-white">
              {formatTaka(loanTakenTotal, numberFormat, hideBalances)}
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-teal-100">
              <Landmark className="h-3.5 w-3.5 text-teal-200" />
              <span>ঋণ পরিশোধ</span>
            </div>
            <p className="font-mono-num mt-1 text-base font-bold text-white">
              {formatTaka(loanRepaidTotal, numberFormat, hideBalances)}
            </p>
          </div>
        </div>
      ) : (
        <div className="relative mt-5 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
            <p className="text-[11px] font-medium text-sky-100">অন্যকে ধার দেওয়া</p>
            <p className="font-mono-num mt-1 text-base font-bold text-white">
              {formatTaka(loanGivenTotal, numberFormat, hideBalances)}
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
            <p className="text-[11px] font-medium text-indigo-100">পাওনা আদায়</p>
            <p className="font-mono-num mt-1 text-base font-bold text-white">
              {formatTaka(loanReceivedTotal, numberFormat, hideBalances)}
            </p>
          </div>

          <div className="col-span-2 flex items-center justify-between rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
            <span className="text-xs font-medium text-emerald-100">মোট অনাদায়ী পাওনা বাকি</span>
            <span className="font-mono-num text-base font-bold text-white">
              {formatTaka(receivableRemaining, numberFormat, hideBalances)}
            </span>
          </div>
        </div>
      )}

      {/* Slide Switcher Dots */}
      <div className="relative mt-3.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setSlide((s) => (s === 0 ? 1 : 0))}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-100/80 hover:text-white"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>{slide === 0 ? 'ধার ও পাওনা দেখুন' : 'আয়-ব্যয় ও ঋণ দেখুন'}</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSlide(0)}
            aria-label="প্রথম কার্ড"
            className={`h-1.5 rounded-full transition-all ${
              slide === 0 ? 'w-5 bg-white' : 'w-1.5 bg-white/40'
            }`}
          />
          <button
            type="button"
            onClick={() => setSlide(1)}
            aria-label="দ্বিতীয় কার্ড"
            className={`h-1.5 rounded-full transition-all ${
              slide === 1 ? 'w-5 bg-white' : 'w-1.5 bg-white/40'
            }`}
          />
        </div>
      </div>
    </section>
  );
};
