import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
  Plus,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import React, {useRef, useState} from 'react';
import {AppSettings, DigitLocale, LedgerState, Wallet} from '../types/ledger';
import {formatCount} from '../utils/formatters';
import {
  USER_PROFILE_IMAGE,
  exportStateAsJSON,
  exportTransactionsAsCSV,
  validateImportedState,
} from '../utils/storage';

interface WalletBackupModalProps {
  isOpen: boolean;
  state: LedgerState;
  onClose: () => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onAddWallet: (name: string) => void;
  onRestoreState: (nextState: LedgerState) => void;
  onClearSampleData: () => void;
}

export function WalletBackupModal({
  isOpen,
  state,
  onClose,
  onUpdateSettings,
  onAddWallet,
  onRestoreState,
  onClearSampleData,
}: WalletBackupModalProps) {
  const [nameInput, setNameInput] = useState(state.settings.userName);
  const [newWalletName, setNewWalletName] = useState('');
  const [feedback, setFeedback] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const hasSampleData = state.transactions.some((t) => t.isSample);
  const digitLocale: DigitLocale = state.settings.digitLocale;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    onUpdateSettings({userName: trimmed});
    setFeedback('প্রোফাইল নাম সেভ হয়েছে');
  };

  const handleCreateWallet = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newWalletName.trim();
    if (!trimmed) return;
    onAddWallet(trimmed);
    setNewWalletName('');
    setFeedback(`"${trimmed}" ওয়ালেট যোগ করা হয়েছে`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const valid = validateImportedState(parsed);
      if (!valid) {
        setFeedback('দুঃখিত, ব্যাকআপ ফাইলটি সঠিক নয়');
        return;
      }
      onRestoreState(valid);
      setFeedback('ব্যাকআপ সফলভাবে রিস্টোর হয়েছে!');
    } catch {
      setFeedback('ফাইল পড়তে সমস্যা হয়েছে');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="প্রোফাইল, ওয়ালেট ও অফলাইন ব্যাকআপ"
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            প্রোফাইল, ওয়ালেট ও ব্যাকআপ
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6 overflow-y-auto">
          {feedback && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Profile Logo & Name */}
          <div className="flex items-center gap-4">
            <img
              src={USER_PROFILE_IMAGE}
              alt="Maruf Profile"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover object-top ring-2 ring-[#0B5D4E] shrink-0"
            />
            <form onSubmit={handleSaveName} className="flex-1 flex items-center gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                aria-label="আপনার নাম"
                className="flex-1 min-w-0 px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-[#0B5D4E] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                সেভ
              </button>
            </form>
          </div>

          {/* Digit Format Preference */}
          <div className="flex items-center justify-between gap-3 py-3 border-y border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                সংখ্যার ধরন
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                বাংলা (১২৩) বা ইংরেজি (123) সংখ্যা বেছে নিন
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => onUpdateSettings({digitLocale: 'bn'})}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  digitLocale === 'bn'
                    ? 'bg-white dark:bg-slate-900 text-[#0B5D4E] dark:text-emerald-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({digitLocale: 'en'})}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  digitLocale === 'en'
                    ? 'bg-white dark:bg-slate-900 text-[#0B5D4E] dark:text-emerald-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Wallets Manager */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2.5">
              ওয়ালেট তালিকা
            </h3>
            <div className="space-y-2 mb-3">
              {state.wallets.map((w: Wallet) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{backgroundColor: w.color}}
                    />
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {w.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    সুরক্ষিত
                  </span>
                </div>
              ))}
            </div>

            <form onSubmit={handleCreateWallet} className="flex items-center gap-2">
              <input
                type="text"
                value={newWalletName}
                onChange={(e) => setNewWalletName(e.target.value)}
                placeholder="নতুন ওয়ালেট (যেমন: রকেট / সেভিংস)"
                className="flex-1 min-w-0 px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B5D4E]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>যোগ</span>
              </button>
            </form>
          </div>

          {/* Permanent Data Lock Status & Backup */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[#0B5D4E] dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-[#0B5D4E] dark:text-emerald-300">
                  ডাটা সুরক্ষা লক সক্রিয় — কোনো তথ্য মুছা যাবে না
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  মোট {formatCount(state.transactions.length, digitLocale)} টি হিসাব
                  তিন স্তরে (IndexedDB + LocalStorage + Mirror) স্থায়ীভাবে সেভ আছে।
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  exportStateAsJSON(state);
                  setFeedback('JSON ব্যাকআপ ডাউনলোড শুরু হয়েছে');
                }}
                className="flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#0B5D4E] dark:text-emerald-400" />
                <span>JSON ব্যাকআপ নিন</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  exportTransactionsAsCSV(state.transactions, state.wallets);
                  setFeedback('CSV ফাইল ডাউনলোড শুরু হয়েছে');
                }}
                className="flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#0B5D4E] dark:text-emerald-400" />
                <span>Excel / CSV ডাউনলোড</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="sm:col-span-2 flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-xs font-semibold text-[#0B5D4E] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>পূর্বের JSON ব্যাকআপ রিস্টোর করুন</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>

          {hasSampleData && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  onClearSampleData();
                  setFeedback('নমুনা হিসাবগুলো সরানো হয়েছে; আপনার নিজের সব ডাটা সুরক্ষিত আছে');
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>শুরুর নমুনা ডাটা সরান (আপনার এন্ট্রি অক্ষত থাকবে)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
