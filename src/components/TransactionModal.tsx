import {Plus, ShieldCheck, X} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {
  CATEGORIES_BY_TYPE,
  DigitLocale,
  TYPE_META,
  Transaction,
  TransactionType,
  Wallet,
} from '../types/ledger';
import {formatCurrency, getLocalDateTimeInputValue, toBengaliDigits} from '../utils/formatters';

interface TransactionModalProps {
  isOpen: boolean;
  initialType: TransactionType;
  editingTransaction: Transaction | null;
  prefillPersonName?: string;
  prefillAmount?: number;
  wallets: Wallet[];
  customCategories: Record<TransactionType, string[]>;
  existingPeople: string[];
  existingTitles: string[];
  digitLocale: DigitLocale;
  onClose: () => void;
  onSave: (
    data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
    newCustomCategory?: string
  ) => void;
}

const BN_TO_EN: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function evaluateAmountExpression(raw: string): number {
  const normalized = raw
    .replace(/[০-৯]/g, (ch) => BN_TO_EN[ch] ?? ch)
    .replace(/[^0-9.+]/g, '');

  if (!normalized) return 0;
  const parts = normalized.split('+').filter(Boolean);
  let total = 0;
  for (const part of parts) {
    const val = parseFloat(part);
    if (!Number.isNaN(val) && Number.isFinite(val)) {
      total += val;
    }
  }
  return Math.round(total);
}

const MAIN_TYPES: TransactionType[] = [
  'income',
  'expense',
  'loan_taken',
  'loan_repaid',
  'loan_given',
  'loan_collected',
];

const QUICK_AMOUNTS = [100, 500, 1000, 5000];

export function TransactionModal({
  isOpen,
  initialType,
  editingTransaction,
  prefillPersonName,
  prefillAmount,
  wallets,
  customCategories,
  existingPeople,
  existingTitles,
  digitLocale,
  onClose,
  onSave,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [amountStr, setAmountStr] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [manualCategory, setManualCategory] = useState('');
  const [walletId, setWalletId] = useState(wallets[0]?.id || 'cash');
  const [personName, setPersonName] = useState('');
  const [date, setDate] = useState(getLocalDateTimeInputValue());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const availableCategories = useMemo(() => {
    const builtIn = CATEGORIES_BY_TYPE[type] || [];
    const custom = customCategories[type] || [];
    const merged = [...builtIn];
    for (const c of custom) {
      if (c && !merged.includes(c)) merged.push(c);
    }
    return merged;
  }, [type, customCategories]);

  useEffect(() => {
    if (!isOpen) return;
    setError('');

    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountStr(String(editingTransaction.amount));
      setTitle(editingTransaction.title);
      setCategory(editingTransaction.category);
      const defaults = CATEGORIES_BY_TYPE[editingTransaction.type] || [];
      const customs = customCategories[editingTransaction.type] || [];
      if (
        !defaults.includes(editingTransaction.category) &&
        !customs.includes(editingTransaction.category)
      ) {
        setManualCategory(editingTransaction.category);
      } else {
        setManualCategory('');
      }
      setWalletId(editingTransaction.walletId);
      setPersonName(editingTransaction.personName || '');
      setDate(editingTransaction.date);
      setNote(editingTransaction.note || '');
    } else {
      setType(initialType);
      setAmountStr(prefillAmount && prefillAmount > 0 ? String(prefillAmount) : '');
      setTitle('');
      setCategory(CATEGORIES_BY_TYPE[initialType][0] || '');
      setManualCategory('');
      setWalletId(wallets[0]?.id || 'cash');
      setPersonName(prefillPersonName || '');
      setDate(getLocalDateTimeInputValue());
      setNote('');
    }
  }, [
    isOpen,
    initialType,
    editingTransaction,
    prefillPersonName,
    prefillAmount,
    wallets,
    customCategories,
  ]);

  if (!isOpen) return null;

  const isLoanType =
    type === 'loan_taken' ||
    type === 'loan_repaid' ||
    type === 'loan_given' ||
    type === 'loan_collected';

  const evaluatedAmount = evaluateAmountExpression(amountStr);
  const hasMathExpression = amountStr.includes('+');

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextCats = [
      ...(CATEGORIES_BY_TYPE[nextType] || []),
      ...(customCategories[nextType] || []),
    ];
    if (!manualCategory.trim() && !nextCats.includes(category)) {
      setCategory(nextCats[0] || '');
    }
  };

  const handleQuickAddAmount = (delta: number) => {
    const next = evaluatedAmount + delta;
    setError('');
    setAmountStr(String(next));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evaluatedAmount || evaluatedAmount <= 0) {
      setError('সঠিক টাকার পরিমাণ লিখুন');
      return;
    }

    if (isLoanType && !personName.trim()) {
      setError('ঋণ বা পাওনার ক্ষেত্রে ব্যক্তির নাম লিখুন');
      return;
    }

    const customCatTrimmed = manualCategory.trim();
    const chosenCategory = customCatTrimmed || category || CATEGORIES_BY_TYPE[type][0];

    const finalTitle =
      title.trim() ||
      (isLoanType && personName.trim()
        ? `${personName.trim()} — ${TYPE_META[type].label}`
        : chosenCategory || TYPE_META[type].label);

    onSave(
      {
        type,
        amount: evaluatedAmount,
        title: finalTitle,
        category: chosenCategory,
        walletId,
        date,
        note: note.trim() || undefined,
        personName: isLoanType ? personName.trim() : undefined,
        isSample: false,
      },
      editingTransaction?.id,
      customCatTrimmed || undefined
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingTransaction ? 'হিসাব সংশোধন' : 'নতুন হিসাব যোগ করুন'}
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {editingTransaction ? 'হিসাব সংশোধন করুন' : 'নতুন হিসাব লিখুন'}
            </h2>
            {editingTransaction && (
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>ডাটা সুরক্ষিত — সংশোধন করা যাবে, মুছা যাবে না</span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Type Segmented Grid */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
              হিসাবের ধরণ
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
              {MAIN_TYPES.map((t) => {
                const active = type === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleTypeChange(t)}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#0B5D4E] text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {TYPE_META[t].shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Amount + Smart Math + Quick-Add Chips */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="tx-amount"
                className="text-xs font-semibold text-slate-600 dark:text-slate-400"
              >
                টাকার পরিমাণ (যোগ চিহ্ন + দিয়েও হিসাব লিখতে পারবেন)
              </label>
              {hasMathExpression && evaluatedAmount > 0 && (
                <span className="text-xs font-bold tabular-nums text-[#0B5D4E] dark:text-emerald-400">
                  মোট = {formatCurrency(evaluatedAmount, digitLocale)}
                </span>
              )}
            </div>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-[#0B5D4E] dark:text-emerald-400">
                ৳
              </span>
              <input
                id="tx-amount"
                type="text"
                inputMode="text"
                autoFocus
                placeholder="০ (যেমন: ৫০০ বা ৫০০+২৫০)"
                value={amountStr}
                onChange={(e) => {
                  setError('');
                  setAmountStr(e.target.value);
                }}
                className="w-full pl-11 pr-4 py-3 text-xl sm:text-2xl font-bold tabular-nums rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
              />
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleQuickAddAmount(amt)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  +{digitLocale === 'bn' ? toBengaliDigits(amt) : amt}
                </button>
              ))}
            </div>
          </div>

          {/* Person Name for Loans */}
          {isLoanType && (
            <div>
              <label
                htmlFor="tx-person"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
              >
                {type === 'loan_taken' || type === 'loan_repaid'
                  ? 'যার কাছ থেকে ঋণ / পরিশোধ করছেন (ব্যক্তির নাম)'
                  : 'যাকে ধার দিয়েছেন / আদায় করছেন (ব্যক্তির নাম)'}
              </label>
              <input
                id="tx-person"
                type="text"
                list="existing-people-list"
                placeholder="যেমন: রাকিব হাসান"
                value={personName}
                onChange={(e) => {
                  setError('');
                  setPersonName(e.target.value);
                }}
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
              />
              {existingPeople.length > 0 && (
                <datalist id="existing-people-list">
                  {existingPeople.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              )}
            </div>
          )}

          {/* Category Selector + Manual Custom Category Input */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              ক্যাটাগরি নির্বাচন করুন বা নিজে লিখুন
            </label>
            <div className="flex flex-wrap gap-1.5">
              {availableCategories.map((cat) => {
                const active = !manualCategory.trim() && category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      setManualCategory('');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-50 dark:bg-emerald-950/70 border-[#0B5D4E] dark:border-emerald-500 text-[#0B5D4E] dark:text-emerald-300 font-semibold'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <Plus className="w-4 h-4 text-[#0B5D4E] dark:text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="ম্যানুয়াল ক্যাটাগরি লিখুন"
                placeholder="ম্যানুয়াল ক্যাটাগরি লিখুন (যেমন: গাড়ি মেরামত, দোকান মালামাল...)"
                value={manualCategory}
                onChange={(e) => setManualCategory(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-dashed border-emerald-400/70 dark:border-emerald-700 bg-emerald-50/40 dark:bg-emerald-950/20 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
              />
            </div>
          </div>

          {/* Title with Smart Suggestions */}
          <div>
            <label
              htmlFor="tx-title"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
            >
              বিবরণ / শিরোনাম
            </label>
            <input
              id="tx-title"
              type="text"
              list="existing-titles-list"
              placeholder={`যেমন: ${manualCategory.trim() || category || TYPE_META[type].label}`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
            />
            {existingTitles.length > 0 && (
              <datalist id="existing-titles-list">
                {existingTitles.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            )}
          </div>

          {/* Wallet + Date Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tx-wallet"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
              >
                ওয়ালেট
              </label>
              <select
                id="tx-wallet"
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
              >
                তারিখ ও সময়
              </label>
              <input
                id="tx-date"
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
              />
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="tx-note"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
            >
              অতিরিক্ত নোট (ঐচ্ছিক)
            </label>
            <input
              id="tx-note"
              type="text"
              placeholder="প্রয়োজনীয় কোনো মন্তব্য লিখুন..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>
          )}

          {/* Action Buttons (No Delete Option — Protected Data) */}
          <div className="pt-2 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-xl bg-[#0B5D4E] hover:bg-[#094D40] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              {editingTransaction ? 'সংশোধন সেভ করুন' : 'সেভ করুন'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
