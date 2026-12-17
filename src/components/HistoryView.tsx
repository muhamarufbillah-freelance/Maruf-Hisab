import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeCheck,
  Calendar,
  FileSpreadsheet,
  HandCoins,
  Plus,
  Search,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {
  DigitLocale,
  TYPE_META,
  Transaction,
  TransactionType,
  Wallet,
} from '../types/ledger';
import {
  formatBanglaDateTime,
  formatCount,
  formatCurrency,
  toBengaliDigits,
} from '../utils/formatters';
import {exportTransactionsAsCSV} from '../utils/storage';

interface HistoryViewProps {
  transactions: Transaction[];
  wallets: Wallet[];
  digitLocale: DigitLocale;
  hideBalances: boolean;
  onEdit: (tx: Transaction) => void;
  onQuickAdd: () => void;
}

type DatePreset = 'today' | '7d' | '30d' | '90d' | 'all' | 'custom';
type TypeFilter = 'all' | 'income' | 'expense' | 'loan_taken' | 'loan_repaid';

const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

function getTodayYMD(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDaysYMD(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getTodayYMD(d);
}

function formatDayGroupHeader(ymd: string, locale: DigitLocale): string {
  const today = getTodayYMD();
  const yesterday = shiftDaysYMD(1);
  if (ymd === today) return 'আজ';
  if (ymd === yesterday) return 'গতকাল';

  const [yStr, mStr, dStr] = ymd.split('-');
  const monthName = BN_MONTHS[Number(mStr) - 1] ?? mStr;
  const dayNum = Number(dStr);
  const dayText = locale === 'bn' ? toBengaliDigits(dayNum) : String(dayNum);
  const yearText = locale === 'bn' ? toBengaliDigits(yStr) : yStr;
  return `${dayText} ${monthName} ${yearText}`;
}

function getTypeStyle(type: TransactionType) {
  switch (type) {
    case 'income':
    case 'loan_collected':
      return {
        icon: ArrowDownLeft,
        iconBox: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
        amountColor: 'text-emerald-700 dark:text-emerald-400',
      };
    case 'expense':
    case 'loan_given':
      return {
        icon: ArrowUpRight,
        iconBox: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300',
        amountColor: 'text-rose-600 dark:text-rose-400',
      };
    case 'loan_taken':
      return {
        icon: HandCoins,
        iconBox: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300',
        amountColor: 'text-amber-700 dark:text-amber-400',
      };
    case 'loan_repaid':
      return {
        icon: BadgeCheck,
        iconBox: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300',
        amountColor: 'text-indigo-700 dark:text-indigo-400',
      };
  }
}

export function HistoryView({
  transactions,
  wallets,
  digitLocale,
  hideBalances,
  onEdit,
  onQuickAdd,
}: HistoryViewProps) {
  const [datePreset, setDatePreset] = useState<DatePreset>('30d');
  const [customStart, setCustomStart] = useState<string>(() => shiftDaysYMD(30));
  const [customEnd, setCustomEnd] = useState<string>(() => getTodayYMD());
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [walletFilter, setWalletFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const walletMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, w.name])),
    [wallets]
  );

  const uniqueCategories = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) {
      if (tx.category?.trim()) set.add(tx.category.trim());
    }
    return Array.from(set).sort();
  }, [transactions]);

  // Compute active date range boundaries (YYYY-MM-DD)
  const {startDate, endDate} = useMemo(() => {
    const today = getTodayYMD();
    switch (datePreset) {
      case 'today':
        return {startDate: today, endDate: today};
      case '7d':
        return {startDate: shiftDaysYMD(6), endDate: today};
      case '30d':
        return {startDate: shiftDaysYMD(29), endDate: today};
      case '90d':
        return {startDate: shiftDaysYMD(89), endDate: today};
      case 'custom':
        return {
          startDate: customStart || '1970-01-01',
          endDate: customEnd || '2999-12-31',
        };
      case 'all':
      default:
        return {startDate: '1970-01-01', endDate: '2999-12-31'};
    }
  }, [datePreset, customStart, customEnd]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return [...transactions]
      .filter((tx) => {
        const ymd = tx.date.slice(0, 10);
        if (ymd < startDate || ymd > endDate) return false;

        if (walletFilter !== 'all' && tx.walletId !== walletFilter) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;

        if (typeFilter !== 'all') {
          if (typeFilter === 'loan_taken') {
            if (tx.type !== 'loan_taken' && tx.type !== 'loan_given') return false;
          } else if (typeFilter === 'loan_repaid') {
            if (tx.type !== 'loan_repaid' && tx.type !== 'loan_collected') return false;
          } else if (tx.type !== typeFilter) {
            return false;
          }
        }

        if (q) {
          const hit =
            tx.title.toLowerCase().includes(q) ||
            tx.category.toLowerCase().includes(q) ||
            (tx.personName && tx.personName.toLowerCase().includes(q)) ||
            (tx.note && tx.note.toLowerCase().includes(q));
          if (!hit) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const diff = new Date(b.date).getTime() - new Date(a.date).getTime();
        return diff !== 0 ? diff : b.createdAt - a.createdAt;
      });
  }, [transactions, startDate, endDate, walletFilter, categoryFilter, typeFilter, searchQuery]);

  // Period Summary Totals for filtered range
  const periodSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    let loan = 0;
    let repaid = 0;
    let net = 0;

    for (const tx of filteredTransactions) {
      const sign = TYPE_META[tx.type].affectsBalance;
      net += sign * tx.amount;
      if (tx.type === 'income') income += tx.amount;
      if (tx.type === 'expense') expense += tx.amount;
      if (tx.type === 'loan_taken') loan += tx.amount;
      if (tx.type === 'loan_repaid') repaid += tx.amount;
    }

    return {income, expense, loan, repaid, net};
  }, [filteredTransactions]);

  // Group filtered transactions by YYYY-MM-DD
  const groupedDays = useMemo(() => {
    const groups = new Map<string, {items: Transaction[]; dayNet: number}>();
    for (const tx of filteredTransactions) {
      const ymd = tx.date.slice(0, 10);
      const entry = groups.get(ymd) || {items: [], dayNet: 0};
      entry.items.push(tx);
      entry.dayNet += TYPE_META[tx.type].affectsBalance * tx.amount;
      groups.set(ymd, entry);
    }
    return Array.from(groups.entries());
  }, [filteredTransactions]);

  const presetButtons: {id: DatePreset; label: string}[] = [
    {id: 'today', label: 'আজ'},
    {id: '7d', label: 'গত ১ সপ্তাহ'},
    {id: '30d', label: 'গত ১ মাস'},
    {id: '90d', label: 'গত ৩ মাস'},
    {id: 'all', label: 'সব সময়'},
    {id: 'custom', label: 'কাস্টম তারিখ'},
  ];

  return (
    <div className="space-y-4">
      {/* Header + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            লেনদেনের হিস্টোরি
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            ১ সপ্তাহ, ১ মাস, ৩ মাস বা কাস্টম তারিখ অনুযায়ী সকল হিসাব দেখুন
          </p>
        </div>

        <div className="flex items-center gap-2">
          {filteredTransactions.length > 0 && (
            <button
              type="button"
              onClick={() => exportTransactionsAsCSV(filteredTransactions, wallets)}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#0B5D4E] dark:text-emerald-400" />
              <span>CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={onQuickAdd}
            className="inline-flex items-center gap-1.5 px-4 min-h-[42px] rounded-xl bg-[#0B5D4E] hover:bg-[#094D40] text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন এন্ট্রি</span>
          </button>
        </div>
      </div>

      {/* Smart Filter Panel */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        {/* Date Range Presets */}
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
            <Calendar className="w-3.5 h-3.5" />
            <span>সময়সীমা নির্বাচন করুন</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {presetButtons.map((btn) => {
              const active = datePreset === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setDatePreset(btn.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#0B5D4E] text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Date Range Pickers */}
        {datePreset === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
            <div>
              <label
                htmlFor="history-start-date"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                শুরুর তারিখ
              </label>
              <input
                id="history-start-date"
                type="date"
                value={customStart}
                max={customEnd || undefined}
                onChange={(e) => setCustomStart(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
              />
            </div>

            <div>
              <label
                htmlFor="history-end-date"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                শেষ তারিখ
              </label>
              <input
                id="history-end-date"
                type="date"
                value={customEnd}
                min={customStart || undefined}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
              />
            </div>
          </div>
        )}

        {/* Search + Wallet + Category Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নাম, বিবরণ, ব্যক্তি বা ক্যাটাগরি খুঁজুন..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="ওয়ালেট ফিল্টার"
              value={walletFilter}
              onChange={(e) => setWalletFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
            >
              <option value="all">সব ওয়ালেট</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="ক্যাটাগরি ফিল্টার"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
            >
              <option value="all">সব ক্যাটাগরি</option>
              {uniqueCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              {id: 'all', label: 'সব ধরণ'},
              {id: 'income', label: 'আয়'},
              {id: 'expense', label: 'ব্যয় / খরচ'},
              {id: 'loan_taken', label: 'ঋণ / পাওনা'},
              {id: 'loan_repaid', label: 'ঋণ পরিশোধ'},
            ] as const
          ).map((tab) => {
            const active = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Filtered Period Summary Strip */}
      <section
        aria-label="নির্বাচিত সময়ের সারাংশ"
        className="grid grid-cols-2 sm:grid-cols-4 gap-3"
      >
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">এই সময়ের আয়</p>
          <p className="mt-0.5 text-base sm:text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatCurrency(periodSummary.income, digitLocale, {masked: hideBalances})}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">এই সময়ের খরচ</p>
          <p className="mt-0.5 text-base sm:text-lg font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {formatCurrency(periodSummary.expense, digitLocale, {masked: hideBalances})}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">ঋণ / পরিশোধ</p>
          <p className="mt-0.5 text-sm sm:text-base font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {formatCurrency(periodSummary.loan, digitLocale, {masked: hideBalances})} /{' '}
            <span className="text-indigo-600 dark:text-indigo-400">
              {formatCurrency(periodSummary.repaid, digitLocale, {masked: hideBalances})}
            </span>
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            মোট ({formatCount(filteredTransactions.length, digitLocale)} টি)
          </p>
          <p
            className={`mt-0.5 text-base sm:text-lg font-bold tabular-nums ${
              periodSummary.net >= 0
                ? 'text-[#0B5D4E] dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(periodSummary.net, digitLocale, {
              showSign: true,
              masked: hideBalances,
            })}
          </p>
        </div>
      </section>

      {/* Date-Grouped Transactions */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6">
        {groupedDays.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              নির্বাচিত তারিখের মধ্যে কোনো লেনদেন পাওয়া যায়নি
            </p>
            <button
              type="button"
              onClick={onQuickAdd}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B5D4E] text-white text-xs font-semibold hover:bg-[#094D40] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন হিসাব যোগ করুন</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {groupedDays.map(([ymd, group]) => (
              <div key={ymd}>
                {/* Day Header */}
                <div className="flex items-center justify-between pb-2 mb-1 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                    {formatDayGroupHeader(ymd, digitLocale)}
                  </h3>
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      group.dayNet >= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatCurrency(group.dayNet, digitLocale, {
                      showSign: true,
                      masked: hideBalances,
                    })}
                  </span>
                </div>

                {/* Day Items */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {group.items.map((tx) => {
                    const style = getTypeStyle(tx.type);
                    const Icon = style.icon;
                    const meta = TYPE_META[tx.type];
                    const walletName = walletMap.get(tx.walletId) || 'ওয়ালেট';
                    const signedAmount =
                      meta.affectsBalance === 1 ? tx.amount : -tx.amount;

                    return (
                      <button
                        key={tx.id}
                        type="button"
                        onClick={() => onEdit(tx)}
                        className="w-full py-3 px-2 -mx-2 rounded-2xl flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${style.iconBox}`}
                          >
                            <Icon className="w-5 h-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {tx.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              <span>{meta.label}</span>
                              <span aria-hidden="true"> · </span>
                              <span>{walletName}</span>
                              {tx.personName && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span>{tx.personName}</span>
                                </>
                              )}
                              <span aria-hidden="true"> · </span>
                              <span>{formatBanglaDateTime(tx.date, digitLocale)}</span>
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p
                            className={`text-sm sm:text-base font-bold tabular-nums ${style.amountColor}`}
                          >
                            {formatCurrency(signedAmount, digitLocale, {
                              showSign: true,
                              masked: hideBalances,
                            })}
                          </p>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500">
                            {tx.category}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
