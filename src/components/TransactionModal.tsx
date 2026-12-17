import React, {useEffect, useMemo, useState} from 'react';
import {Check, Plus, Trash2, X} from 'lucide-react';
import {
  CATEGORY_PRESETS,
  TRANSACTION_META,
  Transaction,
  TransactionType,
  Wallet,
} from '../types/ledger';
import {
  evaluateAmountExpression,
  formatTaka,
  getLocalDateTimeInputValue,
} from '../utils/formatters';
import {PinConfirmModal} from './PinConfirmModal';

interface TransactionModalProps {
  isOpen: boolean;
  initialType: TransactionType;
  editingTransaction: Transaction | null;
  wallets: Wallet[];
  customCategories: Partial<Record<TransactionType, string[]>>;
  knownPeople: string[];
  numberFormat: 'bn' | 'en';
  deletePin: string;
  onClose: () => void;
  onSave: (
    payload: Omit<Transaction, 'id' | 'createdAt'>,
    editingId?: string,
    newCustomCategory?: string
  ) => void;
  onDeleteTransaction?: (id: string) => void;
}

const ALL_TYPES: TransactionType[] = [
  'income',
  'expense',
  'loan_taken',
  'loan_repaid',
  'loan_given',
  'loan_received',
];

const QUICK_AMOUNTS = [100, 500, 1000, 5000];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  initialType,
  editingTransaction,
  wallets,
  customCategories,
  knownPeople,
  numberFormat,
  deletePin,
  onClose,
  onSave,
  onDeleteTransaction,
}) => {
  const [type, setType] = useState<TransactionType>(initialType);
  const [amountInput, setAmountInput] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [showCustomCategoryInput, setShowCustomCategoryInput] = useState(false);
  const [walletId, setWalletId] = useState(wallets[0]?.id || 'w-cash');
  const [person, setPerson] = useState('');
  const [note, setNote] = useState('');
  const [dateTime, setDateTime] = useState(getLocalDateTimeInputValue());
  const [error, setError] = useState('');
  const [showPinDelete, setShowPinDelete] = useState(false);

  const categoriesForType = useMemo(() => {
    const preset = CATEGORY_PRESETS[type] || [];
    const custom = customCategories[type] || [];
    return Array.from(new Set([...custom, ...preset]));
  }, [type, customCategories]);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setShowCustomCategoryInput(false);
    setCustomCategoryInput('');

    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountInput(String(editingTransaction.amount));
      setTitle(editingTransaction.title);
      setCategory(editingTransaction.category);
      setWalletId(editingTransaction.walletId);
      setPerson(editingTransaction.person || '');
      setNote(editingTransaction.note || '');
      setDateTime(getLocalDateTimeInputValue(editingTransaction.date));
    } else {
      setType(initialType);
      setAmountInput('');
      setTitle('');
      const initialCat =
        (customCategories[initialType]?.[0] || CATEGORY_PRESETS[initialType]?.[0]) ?? '';
      setCategory(initialCat);
      setWalletId(wallets[0]?.id || 'w-cash');
      setPerson('');
      setNote('');
      setDateTime(getLocalDateTimeInputValue());
    }
  }, [isOpen, initialType, editingTransaction, wallets, customCategories]);

  useEffect(() => {
    if (!editingTransaction && isOpen) {
      const firstCat = (customCategories[type]?.[0] || CATEGORY_PRESETS[type]?.[0]) ?? '';
      setCategory(firstCat);
    }
  }, [type, editingTransaction, isOpen, customCategories]);

  if (!isOpen) return null;

  const parsedAmount = evaluateAmountExpression(amountInput);
  const isLoanType =
    type === 'loan_taken' ||
    type === 'loan_repaid' ||
    type === 'loan_given' ||
    type === 'loan_received';

  const handleQuickAdd = (chip: number) => {
    const next = parsedAmount + chip;
    setAmountInput(String(next));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedAmount <= 0) {
      setError('সঠিক টাকার পরিমাণ লিখুন।');
      return;
    }

    const finalCategory =
      (showCustomCategoryInput && customCategoryInput.trim()) ||
      category.trim() ||
      TRANSACTION_META[type].label;

    const finalTitle = title.trim() || finalCategory;
    const isoDate = dateTime ? new Date(dateTime).toISOString() : new Date().toISOString();

    const maybeNewCustom =
      showCustomCategoryInput && customCategoryInput.trim()
        ? customCategoryInput.trim()
        : undefined;

    onSave(
      {
        type,
        amount: parsedAmount,
        title: finalTitle,
        category: finalCategory,
        walletId,
        person: isLoanType ? person.trim() || undefined : undefined,
        note: note.trim() || undefined,
        date: isoDate,
        isSample: false,
      },
      editingTransaction?.id,
      maybeNewCustom
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-[#141D1A] sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {editingTransaction ? 'হিসাব সম্পাদনা করুন' : 'নতুন হিসাব যোগ করুন'}
          </h2>
          <div className="flex items-center gap-1.5">
            {editingTransaction && onDeleteTransaction && (
              <button
                type="button"
                onClick={() => setShowPinDelete(true)}
                aria-label="এন্ট্রি মুছুন"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Type Pills */}
          <div className="grid grid-cols-3 gap-1.5">
            {ALL_TYPES.map((t) => {
              const meta = TRANSACTION_META[t];
              const active = type === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#0B5D4E] text-white shadow-xs'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>

          {/* Amount input with + math evaluation */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                টাকার পরিমাণ (যেমন: 500+250 লেখা যাবে)
              </label>
              {amountInput.includes('+') && parsedAmount > 0 && (
                <span className="font-mono-num text-xs font-bold text-[#0B5D4E] dark:text-emerald-400">
                  মোট = {formatTaka(parsedAmount, numberFormat)}
                </span>
              )}
            </div>
            <input
              type="text"
              inputMode="text"
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                if (error) setError('');
              }}
              placeholder="৳ ০"
              className="font-mono-num w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-2xl font-bold text-slate-900 outline-none focus:border-[#0B5D4E] focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleQuickAdd(amt)}
                  className="font-mono-num rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  +{amt}
                </button>
              ))}
            </div>
          </div>

          {/* Category selector + manual custom category */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                ক্যাটাগরি
              </label>
              <button
                type="button"
                onClick={() => setShowCustomCategoryInput((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D4E] hover:underline dark:text-emerald-400"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{showCustomCategoryInput ? 'তালিকা থেকে বাছাই' : 'নিজের ক্যাটাগরি লিখুন'}</span>
              </button>
            </div>

            {showCustomCategoryInput ? (
              <input
                type="text"
                value={customCategoryInput}
                onChange={(e) => setCustomCategoryInput(e.target.value)}
                placeholder="নতুন ক্যাটাগরির নাম লিখুন (যেমন: গাড়ির তেল)..."
                className="w-full rounded-2xl border border-[#0B5D4E] bg-emerald-50/30 px-3.5 py-2.5 text-sm text-slate-900 outline-none dark:border-emerald-600 dark:bg-slate-900 dark:text-white"
              />
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {categoriesForType.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-[#0B5D4E] text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                      <span>{cat}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Title & Wallet */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                শিরোনাম / বিবরণ
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="যেমন: দুপুরের খাবার বা বেতন"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                ওয়ালেট / মাধ্যম
              </label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isLoanType && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                ব্যক্তির নাম (যার সাথে ঋণ/ধার লেনদেন)
              </label>
              <input
                type="text"
                list="known-people-list"
                value={person}
                onChange={(e) => setPerson(e.target.value)}
                placeholder="ব্যক্তির নাম লিখুন..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <datalist id="known-people-list">
                {knownPeople.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                তারিখ ও সময়
              </label>
              <input
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                সংক্ষিপ্ত নোট (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="অতিরিক্ত তথ্য..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>
          )}

          <button
            type="submit"
            className="w-full rounded-2xl bg-[#0B5D4E] py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#094c3f] active:scale-[0.99]"
          >
            {editingTransaction ? 'হিসাব আপডেট করুন' : 'হিসাব সংরক্ষণ করুন'}
          </button>
        </form>
      </div>

      <PinConfirmModal
        isOpen={showPinDelete}
        title="এই হিসাবটি মুছে ফেলুন"
        description="এন্ট্রিটি স্থায়ীভাবে মুছে ফেলতে সিকিউরিটি পিন দিন।"
        itemSummary={editingTransaction ? `${editingTransaction.title} — ${formatTaka(editingTransaction.amount, numberFormat)}` : undefined}
        expectedPin={deletePin}
        confirmLabel="হ্যাঁ, মুছুন"
        onClose={() => setShowPinDelete(false)}
        onVerified={() => {
          if (editingTransaction && onDeleteTransaction) {
            onDeleteTransaction(editingTransaction.id);
            setShowPinDelete(false);
            onClose();
          }
        }}
      />
    </div>
  );
};
