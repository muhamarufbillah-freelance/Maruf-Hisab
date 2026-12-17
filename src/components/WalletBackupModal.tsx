import React, {useMemo, useRef, useState} from 'react';
import {
  CheckSquare,
  Download,
  FileSpreadsheet,
  KeyRound,
  Plus,
  ShieldAlert,
  Square,
  Trash2,
  Upload,
  User,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import {
  DeleteSectionKey,
  LedgerState,
  Transaction,
  Wallet,
  WalletType,
} from '../types/ledger';
import {formatDigits, formatTaka, normalizeDigits} from '../utils/formatters';
import {
  exportLedgerJSON,
  exportTransactionsCSV,
  getWalletBalance,
  normalizeState,
} from '../utils/storage';
import {PinConfirmModal} from './PinConfirmModal';

interface WalletBackupModalProps {
  isOpen: boolean;
  state: LedgerState;
  onClose: () => void;
  onUpdateProfile: (name: string, subtitle: string) => void;
  onToggleNumberFormat: (format: 'bn' | 'en') => void;
  onUpdateDeletePin: (nextPin: string) => void;
  onAddWallet: (wallet: Omit<Wallet, 'id'>) => void;
  onUpdateWalletOpeningBalance: (walletId: string, openingBalance: number) => void;
  onImportState: (nextState: LedgerState) => void;
  onDeleteSections: (sections: DeleteSectionKey[]) => void;
}

const SECTION_ITEMS: {
  key: DeleteSectionKey;
  title: string;
  subtitle: string;
  danger?: boolean;
}[] = [
  {key: 'sample_only', title: 'শুরুতে থাকা নমুনা (Sample) ডাটা', subtitle: 'শুধু ডেমো এন্ট্রিগুলো পরিষ্কার করবে'},
  {key: 'income', title: 'আয় সেকশন', subtitle: 'সব আয়ের হিসাব মুছবে'},
  {key: 'expense', title: 'ব্যয় / খরচ সেকশন', subtitle: 'সব খরচের হিসাব মুছবে'},
  {key: 'loan_taken', title: 'ঋণ নেওয়া সেকশন', subtitle: 'নেওয়া ঋণের সব এন্ট্রি মুছবে'},
  {key: 'loan_repaid', title: 'ঋণ পরিশোধ সেকশন', subtitle: 'পরিশোধের সব এন্ট্রি মুছবে'},
  {key: 'loan_given', title: 'ধার দেওয়া সেকশন', subtitle: 'অন্যকে দেওয়া ধারের হিসাব মুছবে'},
  {key: 'loan_received', title: 'পাওনা আদায় সেকশন', subtitle: 'আদায় হওয়া পাওনার হিসাব মুছবে'},
  {key: 'custom_categories', title: 'নিজস্ব কাস্টম ক্যাটাগরি', subtitle: 'আপনার যোগ করা ক্যাটাগরি তালিকা মুছবে'},
  {
    key: 'all_transactions',
    title: 'সব লেনদেন একসাথে মুছুন',
    subtitle: 'ওয়ালেট ঠিক রেখে সব আয়-ব্যয় ও ঋণের ডাটা খালি করবে',
    danger: true,
  },
];

export const WalletBackupModal: React.FC<WalletBackupModalProps> = ({
  isOpen,
  state,
  onClose,
  onUpdateProfile,
  onToggleNumberFormat,
  onUpdateDeletePin,
  onAddWallet,
  onUpdateWalletOpeningBalance,
  onImportState,
  onDeleteSections,
}) => {
  const [activeTab, setActiveTab] = useState<'data' | 'wallets' | 'profile'>('data');

  const [nameInput, setNameInput] = useState(state.profile.name);
  const [subtitleInput, setSubtitleInput] = useState(state.profile.subtitle);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [pinMsg, setPinMsg] = useState('');

  const [newWalletName, setNewWalletName] = useState('');
  const [newWalletType, setNewWalletType] = useState<WalletType>('cash');
  const [newWalletBalance, setNewWalletBalance] = useState('');

  const [selectedSections, setSelectedSections] = useState<DeleteSectionKey[]>([]);
  const [showSectionPinModal, setShowSectionPinModal] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sectionCounts = useMemo(() => {
    const counts: Record<DeleteSectionKey, number> = {
      income: 0,
      expense: 0,
      loan_taken: 0,
      loan_repaid: 0,
      loan_given: 0,
      loan_received: 0,
      sample_only: 0,
      custom_categories: Object.values(state.customCategories).reduce(
        (acc, list) => acc + (list?.length ?? 0),
        0
      ),
      all_transactions: state.transactions.length,
    };

    for (const tx of state.transactions as Transaction[]) {
      counts[tx.type] += 1;
      if (tx.isSample) counts.sample_only += 1;
    }
    return counts;
  }, [state.transactions, state.customCategories]);

  if (!isOpen) return null;

  const toggleSection = (key: DeleteSectionKey) => {
    setSelectedSections((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(nameInput.trim() || state.profile.name, subtitleInput.trim());
    setStatusNote('প্রোফাইল তথ্য সংরক্ষিত হয়েছে।');
  };

  const handleChangePin = (e: React.FormEvent) => {
    e.preventDefault();
    const cur = normalizeDigits(currentPinInput).replace(/\D/g, '');
    const nxt = normalizeDigits(newPinInput).replace(/\D/g, '');
    if (cur !== state.settings.deletePin) {
      setPinMsg('বর্তমান পিন সঠিক নয়।');
      return;
    }
    if (nxt.length !== 4) {
      setPinMsg('নতুন পিন অবশ্যই ৪ সংখ্যার হতে হবে।');
      return;
    }
    onUpdateDeletePin(nxt);
    setCurrentPinInput('');
    setNewPinInput('');
    setPinMsg('সিকিউরিটি পিন সফলভাবে পরিবর্তন হয়েছে।');
  };

  const handleCreateWallet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWalletName.trim()) return;
    const bal = parseFloat(normalizeDigits(newWalletBalance) || '0') || 0;
    const colorByType: Record<WalletType, string> = {
      cash: '#0B5D4E',
      bkash: '#E2136E',
      nagad: '#F26522',
      bank: '#2563EB',
    };
    onAddWallet({
      name: newWalletName.trim(),
      type: newWalletType,
      openingBalance: bal,
      color: colorByType[newWalletType],
    });
    setNewWalletName('');
    setNewWalletBalance('');
    setStatusNote('নতুন ওয়ালেট যুক্ত করা হয়েছে।');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = normalizeState(JSON.parse(text));
      onImportState(parsed);
      setStatusNote('ব্যাকআপ ফাইল থেকে সব ডাটা রিস্টোর হয়েছে।');
    } catch {
      setStatusNote('সঠিক JSON ব্যাকআপ ফাইল নির্বাচন করুন।');
    } finally {
      e.target.value = '';
    }
  };

  const selectedSectionSummary = selectedSections
    .map((k) => SECTION_ITEMS.find((i) => i.key === k)?.title)
    .filter(Boolean)
    .join(', ');

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-[#141D1A] sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              সেটিংস, ব্যাকআপ ও ডাটা ম্যানেজার
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              সেকশন অনুযায়ী ডাটা মুছুন, ওয়ালেট বা ব্যাকআপ পরিচালনা করুন
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segment Tabs */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-slate-100 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-slate-900/40">
          <button
            type="button"
            onClick={() => setActiveTab('data')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
              activeTab === 'data'
                ? 'bg-[#0B5D4E] text-white shadow-xs'
                : 'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>ডাটা ও মুছা</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('wallets')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
              activeTab === 'wallets'
                ? 'bg-[#0B5D4E] text-white shadow-xs'
                : 'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <WalletIcon className="h-3.5 w-3.5" />
            <span>ওয়ালেট</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
              activeTab === 'profile'
                ? 'bg-[#0B5D4E] text-white shadow-xs'
                : 'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>প্রোফাইল ও পিন</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {statusNote && (
            <div className="rounded-2xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              {statusNote}
            </div>
          )}

          {activeTab === 'data' && (
            <div className="space-y-5">
              {/* Section-wise Delete Panel */}
              <div className="space-y-2.5 rounded-2xl border border-rose-200/80 bg-rose-50/40 p-4 dark:border-rose-900/40 dark:bg-rose-950/20">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      সেকশন অনুযায়ী পূর্বের ডাটা মুছুন
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      যে সেকশনগুলো মুছতে চান সিলেক্ট করুন (ডিফল্ট পিন: 1234)
                    </p>
                  </div>
                  <span className="font-mono-num rounded-lg bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                    PIN লক
                  </span>
                </div>

                <div className="space-y-1.5">
                  {SECTION_ITEMS.map((item) => {
                    const checked = selectedSections.includes(item.key);
                    const count = sectionCounts[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggleSection(item.key)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                          checked
                            ? 'border-rose-400 bg-rose-50 dark:border-rose-700 dark:bg-rose-950/50'
                            : 'border-slate-200/80 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#141D1A]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {checked ? (
                            <CheckSquare className="h-4 w-4 shrink-0 text-rose-600" />
                          ) : (
                            <Square className="h-4 w-4 shrink-0 text-slate-400" />
                          )}
                          <div className="min-w-0">
                            <p
                              className={`truncate text-xs font-bold ${
                                item.danger
                                  ? 'text-rose-700 dark:text-rose-400'
                                  : 'text-slate-800 dark:text-slate-100'
                              }`}
                            >
                              {item.title}
                            </p>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>

                        <span className="font-mono-num shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {formatDigits(count, state.settings.numberFormat)}টি
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={selectedSections.length === 0}
                  onClick={() => setShowSectionPinModal(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>
                    নির্বাচিত সেকশন মুছুন ({formatDigits(selectedSections.length, state.settings.numberFormat)})
                  </span>
                </button>
              </div>

              {/* Backup & Export */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  অফলাইন ব্যাকআপ ও এক্সপোর্ট
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => {
                      exportLedgerJSON(state);
                      setStatusNote('JSON ব্যাকআপ ফাইল ডাউনলোড শুরু হয়েছে।');
                    }}
                    className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <Download className="h-4 w-4 text-[#0B5D4E]" />
                    <span>JSON ব্যাকআপ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportTransactionsCSV(state.transactions, state.wallets);
                      setStatusNote('Excel-সাপোর্টেড CSV ফাইল ডাউনলোড শুরু হয়েছে।');
                    }}
                    className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                    <span>CSV এক্সপোর্ট</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <Upload className="h-4 w-4 text-sky-600" />
                    <span>JSON রিস্টোর</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleRestoreFile}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'wallets' && (
            <div className="space-y-4">
              <div className="space-y-2">
                {state.wallets.map((w) => {
                  const currentBal = getWalletBalance(w, state.transactions);
                  return (
                    <div
                      key={w.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3 dark:border-slate-800"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{w.name}</p>
                        <p className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                          বর্তমান: {formatTaka(currentBal, state.settings.numberFormat)}
                        </p>
                      </div>
                      <div className="text-right">
                        <label className="block text-[10px] text-slate-400">শুরুর ব্যালেন্স</label>
                        <input
                          type="number"
                          value={w.openingBalance}
                          onChange={(e) =>
                            onUpdateWalletOpeningBalance(
                              w.id,
                              parseFloat(e.target.value || '0') || 0
                            )
                          }
                          className="font-mono-num w-28 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-right text-xs font-semibold text-slate-800 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleCreateWallet}
                className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/40"
              >
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  নতুন ওয়ালেট যোগ করুন
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={newWalletName}
                    onChange={(e) => setNewWalletName(e.target.value)}
                    placeholder="ওয়ালেটের নাম"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <select
                    value={newWalletType}
                    onChange={(e) => setNewWalletType(e.target.value as WalletType)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="cash">নগদ ক্যাশ</option>
                    <option value="bkash">বিকাশ</option>
                    <option value="nagad">নগদ</option>
                    <option value="bank">ব্যাংক</option>
                  </select>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={newWalletBalance}
                    onChange={(e) => setNewWalletBalance(e.target.value)}
                    placeholder="শুরুর টাকা"
                    className="font-mono-num rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D4E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#094c3f]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>ওয়ালেট যোগ করুন</span>
                </button>
              </form>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-4">
              <form onSubmit={handleSaveProfile} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    হিসাব খাতার নাম / প্রোফাইল
                  </label>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    সাবটাইটেল
                  </label>
                  <input
                    type="text"
                    value={subtitleInput}
                    onChange={(e) => setSubtitleInput(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    সংখ্যার ধরন (বাংলা / English)
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleNumberFormat('bn')}
                      className={`rounded-xl px-3 py-1 text-xs font-semibold ${
                        state.settings.numberFormat === 'bn'
                          ? 'bg-[#0B5D4E] text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      বাংলা
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleNumberFormat('en')}
                      className={`rounded-xl px-3 py-1 text-xs font-semibold ${
                        state.settings.numberFormat === 'en'
                          ? 'bg-[#0B5D4E] text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      English
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-2xl bg-[#0B5D4E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#094c3f]"
                >
                  প্রোফাইল সংরক্ষণ করুন
                </button>
              </form>

              <form
                onSubmit={handleChangePin}
                className="space-y-2.5 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#0B5D4E]" />
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    ডাটা মোছার সিকিউরিটি পিন পরিবর্তন
                  </h4>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={currentPinInput}
                    onChange={(e) => setCurrentPinInput(e.target.value)}
                    placeholder="বর্তমান পিন (1234)"
                    className="font-mono-num rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPinInput}
                    onChange={(e) => setNewPinInput(e.target.value)}
                    placeholder="নতুন ৪ সংখ্যার পিন"
                    className="font-mono-num rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0B5D4E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                {pinMsg && (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {pinMsg}
                  </p>
                )}
                <button
                  type="submit"
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  পিন আপডেট করুন
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      <PinConfirmModal
        isOpen={showSectionPinModal}
        title="সেকশন অনুযায়ী ডাটা মুছুন"
        description="সিলেক্ট করা সেকশনগুলোর পূর্বের সব ডাটা স্থায়ীভাবে মুছে যাবে। নিশ্চিত করতে আপনার ৪ সংখ্যার পিন দিন।"
        itemSummary={selectedSectionSummary}
        expectedPin={state.settings.deletePin}
        confirmLabel="সেকশন মুছে ফেলুন"
        onClose={() => setShowSectionPinModal(false)}
        onVerified={() => {
          onDeleteSections(selectedSections);
          setSelectedSections([]);
          setShowSectionPinModal(false);
          setStatusNote('নির্বাচিত সেকশনের ডাটা পিন যাচাইয়ের মাধ্যমে মুছে ফেলা হয়েছে।');
        }}
      />
    </div>
  );
};
