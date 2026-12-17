import React, {useEffect, useRef, useState} from 'react';
import {AlertTriangle, Lock, ShieldCheck, X} from 'lucide-react';
import {normalizeDigits} from '../utils/formatters';

interface PinConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  itemSummary?: string;
  expectedPin: string;
  confirmLabel?: string;
  onClose: () => void;
  onVerified: () => void;
}

export const PinConfirmModal: React.FC<PinConfirmModalProps> = ({
  isOpen,
  title,
  description,
  itemSummary,
  expectedPin,
  confirmLabel = 'নিশ্চিত হয়ে মুছুন',
  onClose,
  onVerified,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPinInput('');
      setError('');
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePinChange = (raw: string) => {
    const cleaned = normalizeDigits(raw).replace(/\D/g, '').slice(0, 4);
    setPinInput(cleaned);
    if (error) setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.length < 4) {
      setError('দয়া করে ৪ সংখ্যার পিন লিখুন।');
      return;
    }
    if (pinInput !== expectedPin) {
      setError('পিন সঠিক নয়! আবার চেষ্টা করুন (ডিফল্ট পিন: 1234)।');
      return;
    }
    onVerified();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#141D1A]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">নিরাপত্তা পিন যাচাই</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {description}
        </p>

        {itemSummary && (
          <div className="mt-3 flex items-start gap-2 rounded-2xl bg-rose-50/80 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{itemSummary}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>৪ সংখ্যার সিকিউরিটি পিন দিন</span>
              <span className="font-mono-num text-[11px] font-normal text-slate-400">
                ডিফল্ট: 1234
              </span>
            </label>
            <input
              ref={inputRef}
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={4}
              value={pinInput}
              onChange={(e) => handlePinChange(e.target.value)}
              placeholder="••••"
              className="font-mono-num w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-2xl font-bold tracking-[0.55em] text-slate-900 outline-none transition focus:border-[#0B5D4E] focus:bg-white focus:ring-2 focus:ring-[#0B5D4E]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-500"
            />
            {error && (
              <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 active:scale-[0.99]"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{confirmLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
