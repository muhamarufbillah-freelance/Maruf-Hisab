import React, {useMemo, useState} from 'react';
import {
  Calendar,
  CheckSquare,
  Download,
  Edit3,
  Filter,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  TRANSACTION_META,
  Transaction,
  TransactionType,
  Wallet,
} from '../types/ledger';
import {
  formatBanglaDateTime,
  formatDigits,
  formatTaka,
} from '../utils/formatters';
import {exportTransactionsCSV} from '../utils/storage';
import {PinConfirmModal} from './PinConfirmModal';

type DatePreset = 'today' | 'week' | 'month' | '3months' | 'all' | 'custom';

interface HistoryViewProps {
  transactions: Transaction[];
  wallets: Wallet[];
  numberFormat: 'bn' | 'en';
  hideBalances: boolean;
  deletePin: string;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteSelected: (ids: string[]) => void;
}

const PRESET_LABELS: {id: DatePreset; label: string}[] = [
  {id: 'today', label: 'আজ'},
  {id: 'week', label: 'গত ১ সপ্তাহ'},
  {id: 'month', label: 'গত ১ মাস'},
  {id: '3months', label: 'গত ৩ মাস'},
  {id: 'all', label: 'সব সময়'},
  {id: 'custom', label: 'কাস্টম তারিখ'},
];

export const HistoryView: React.FC<HistoryViewProps> = ({
  transactions,
  wallets,
  numberFormat,
  hideBalances,
  deletePin,
  onEditTransaction,
  onDeleteSelected,
}) => {
  const [preset, setPreset] = useState<DatePreset>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | TransactionType>('all');
  const [selectedWallet, setSelectedWallet] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pendingDeleteIds, setPendingDeleteIds] = useState<string[] | null>(null);

  const walletMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, w.name])),
    [wallets]
  );

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) {
      if (tx.category) set.add(tx.category);
    }
    return Array.from(set);
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const q = searchQuery.trim().toLowerCase();

    return [...transactions]
      .filter((tx) => {
        const txTime = new Date(tx.date).getTime();

        if (preset === 'today') {
          if (txTime < startOfToday) return false;
        } else if (preset === 'week') {
          const cutoff = startOfToday - 6 * 24 * 60 * 60 * 1000;
          if (txTime < cutoff) return false;
        } else if (preset === 'month') {
          const cutoff = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate()).getTime();
          if (txTime < cutoff) return false;
        } else if (preset === '3months') {
          const cutoff = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate()).getTime();
          if (txTime < cutoff) return false;
        } else if (preset === 'custom') {
          if (customStart) {
            const s = new Date(customStart).setHours(0, 0, 0, 0);
            if (txTime < s) return false;
          }
          if (customEnd) {
            const e = new Date(customEnd).setHours(23, 59, 59, 999);
            if (txTime > e) return false;
          }
        }

        if (selectedType !== 'all' && tx.type !== selectedType) return false;
        if (selectedWallet !== 'all' && tx.walletId !== selectedWallet) return false;
        if (selectedCategory !== 'all' && tx.category !== selectedCategory) return false;

        if (q) {
          const hay = [tx.title, tx.category, tx.person || '', tx.note || '']
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [
    transactions,
    preset,
    customStart,
    customEnd,
    searchQuery,
    selectedType,
    selectedWallet,
    selectedCategory,
  ]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTransactions) {
      if (tx.type === 'income') income += tx.amount;
      if (tx.type === 'expense') expense += tx.amount;
    }
    return {income, expense, count: filteredTransactions.length};
  }, [filteredTransactions]);

  const filteredIdSet = useMemo(
    () => new Set(filteredTransactions.map((t) => t.id)),
    [filteredTransactions]
  );

  const visibleSelectedCount = useMemo(
    () => selectedIds.filter((id) => filteredIdSet.has(id)).length,
    [selectedIds, filteredIdSet]
  );

  const allFilteredSelected =
    filteredTransactions.length > 0 && visibleSelectedCount === filteredTransactions.length;

  const toggleSelectMode = () => {
    if (selectMode) {
      setSelectMode(false);
      setSelectedIds([]);
    } else {
      setSelectMode(true);
    }
  };

  const toggleItemSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filteredTransactions.map((t) => t.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const handleConfirmDelete = () => {
    if (!pendingDeleteIds || pendingDeleteIds.length === 0) return;
    onDeleteSelected(pendingDeleteIds);
    setSelectedIds((prev) => prev.filter((id) => !pendingDeleteIds.includes(id)));
    setPendingDeleteIds(null);
    setSelectMode(false);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">লেনদেনের হিস্টোরি</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            তারিখ অনুযায়ী ফিল্টার, অনুসন্ধান এবং সিলেক্ট করে পিন দিয়ে মুছুন
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSelectMode}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              selectMode
                ? 'bg-rose-600 text-white shadow-sm hover:bg-rose-700'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#141D1A] dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {selectMode ? <X className="h-3.5 w-3.5" /> : <CheckSquare className="h-3.5 w-3.5" />}
            <span>{selectMode ? 'বাতিল করুন' : 'সিলেক্ট করে মুছুন'}</span>
          </button>

          <button
            type="button"
            onClick={() => exportTransactionsCSV(filteredTransactions, wallets)}
            disabled={filteredTransactions.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-[#141D1A] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Multi-select sticky action bar */}
      {selectMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 dark:border-rose-900/50 dark:bg-rose-950/40">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectAllFiltered}
              disabled={filteredTransactions.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 disabled:opacity-40 dark:bg-slate-900 dark:text-slate-100"
            >
              {allFilteredSelected ? (
                <CheckSquare className="h-3.5 w-3.5 text-rose-600" />
              ) : (
                <Square className="h-3.5 w-3.5 text-slate-400" />
              )}
              <span>{allFilteredSelected ? 'সব আনসিলেক্ট' : 'সবগুলো সিলেক্ট'}</span>
            </button>
            <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
              সিলেক্টেড: {formatDigits(selectedIds.length, numberFormat)}টি
            </span>
          </div>

          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={() => setPendingDeleteIds(selectedIds)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>মুছুন ({formatDigits(selectedIds.length, numberFormat)})</span>
          </button>
        </div>
      )}

      {/* Date preset buttons */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {PRESET_LABELS.map((item) => {
          const active = preset === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setPreset(item.id)}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-[#0B5D4E] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#141D1A] dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {preset === 'custom' && (
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#141D1A]">
          <div>
            <label className="mb-1 flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <Calendar className="h-3 w-3" /> শুরুর তারিখ
            </label>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <Calendar className="h-3 w-3" /> শেষ তারিখ
            </label>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>
      )}

      {/* Search and dropdown filters */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="শিরোনাম, ব্যক্তির নাম বা নোট খুঁজুন..."
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-[#0B5D4E] dark:border-slate-800 dark:bg-[#141D1A] dark:text-white"
          />
        </div>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value as 'all' | TransactionType)}
          aria-label="ধরন অনুযায়ী ফিল্টার"
          className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-[#0B5D4E] dark:border-slate-800 dark:bg-[#141D1A] dark:text-slate-200"
        >
          <option value="all">সব ধরন</option>
          <option value="income">আয়</option>
          <option value="expense">ব্যয় / খরচ</option>
          <option value="loan_taken">ঋণ নেওয়া</option>
          <option value="loan_repaid">ঋণ পরিশোধ</option>
          <option value="loan_given">ধার দেওয়া</option>
          <option value="loan_received">পাওনা আদায়</option>
        </select>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
          <select
            value={selectedWallet}
            onChange={(e) => setSelectedWallet(e.target.value)}
            aria-label="ওয়ালেট ফিল্টার"
            className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-[#0B5D4E] dark:border-slate-800 dark:bg-[#141D1A] dark:text-slate-200"
          >
            <option value="all">সব ওয়ালেট</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {availableCategories.length > 0 && (
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="ক্যাটাগরি ফিল্টার"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#0B5D4E] dark:border-slate-800 dark:bg-[#141D1A] dark:text-slate-200"
          >
            <option value="all">সব ক্যাটাগরি</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#141D1A]">
        <div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">ফিল্টারকৃত আয়</p>
          <p className="font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-400">
            {formatTaka(summary.income, numberFormat, hideBalances)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">ফিল্টারকৃত খরচ</p>
          <p className="font-mono-num text-sm font-bold text-rose-600 dark:text-rose-400">
            {formatTaka(summary.expense, numberFormat, hideBalances)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">মোট এন্ট্রি</p>
          <p className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
            {formatDigits(summary.count, numberFormat)}টি
          </p>
        </div>
      </div>

      {/* Transaction list */}
      {filteredTransactions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-4 py-12 text-center dark:border-slate-800 dark:bg-[#141D1A]">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            কোনো লেনদেন পাওয়া যায়নি
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            ফিল্টার পরিবর্তন করুন অথবা নিচের (+) বাটন থেকে নতুন হিসাব যোগ করুন।
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredTransactions.map((tx) => {
            const meta = TRANSACTION_META[tx.type];
            const isSelected = selectedIds.includes(tx.id);
            const walletName = walletMap.get(tx.walletId) || 'ওয়ালেট';

            return (
              <div
                key={tx.id}
                onClick={() => {
                  if (selectMode) {
                    toggleItemSelection(tx.id);
                  } else {
                    onEditTransaction(tx);
                  }
                }}
                className={`group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                  isSelected
                    ? 'border-rose-400 bg-rose-50/70 dark:border-rose-700 dark:bg-rose-950/30'
                    : 'border-slate-200/80 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#141D1A] dark:hover:border-slate-700'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  {selectMode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleItemSelection(tx.id);
                      }}
                      className="shrink-0 text-slate-400"
                      aria-label="এন্ট্রি সিলেক্ট করুন"
                    >
                      {isSelected ? (
                        <CheckSquare className="h-5 w-5 text-rose-600" />
                      ) : (
                        <Square className="h-5 w-5" />
                      )}
                    </button>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block rounded-lg px-2 py-0.5 text-[11px] font-semibold ${meta.badgeBg} ${meta.badgeText}`}
                      >
                        {meta.shortLabel}
                      </span>
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {tx.title}
                      </p>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                      {tx.category} · {walletName}
                      {tx.person ? ` · ${tx.person}` : ''} ·{' '}
                      {formatBanglaDateTime(tx.date, numberFormat)}
                    </p>
                    {tx.note && (
                      <p className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
                        {tx.note}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className={`font-mono-num text-sm font-bold ${meta.amountColor}`}>
                    {meta.sign}
                    {formatTaka(tx.amount, numberFormat, hideBalances).replace(/^[+-]/, '')}
                  </span>

                  {!selectMode && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditTransaction(tx);
                        }}
                        aria-label="সম্পাদনা করুন"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDeleteIds([tx.id]);
                        }}
                        aria-label="মুছে ফেলুন"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PinConfirmModal
        isOpen={Boolean(pendingDeleteIds && pendingDeleteIds.length > 0)}
        title="নির্বাচিত হিসাব মুছে ফেলুন"
        description="সিলেক্ট করা পূর্বের হিসাবগুলো স্থায়ীভাবে মুছে যাবে। নিশ্চিত করতে পিন দিন।"
        itemSummary={
          pendingDeleteIds
            ? `মোট ${formatDigits(pendingDeleteIds.length, numberFormat)}টি এন্ট্রি মুছে ফেলা হবে।`
            : undefined
        }
        expectedPin={deletePin}
        confirmLabel="হ্যাঁ, মুছুন"
        onClose={() => setPendingDeleteIds(null)}
        onVerified={handleConfirmDelete}
      />
    </section>
  );
};
