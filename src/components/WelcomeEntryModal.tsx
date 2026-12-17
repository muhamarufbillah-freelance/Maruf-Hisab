import React, {useState} from 'react';

interface WelcomeEntryModalProps {
  isOpen: boolean;
  defaultName?: string;
  onEnter: (name: string, emoji: string) => void;
}

export function WelcomeEntryModal({
  isOpen,
  defaultName = '',
  onEnter,
}: WelcomeEntryModalProps) {
  const [customName, setCustomName] = useState(defaultName);
  const [selectedEmoji, setSelectedEmoji] = useState('❤️');

  if (!isOpen) return null;

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    onEnter(trimmed, selectedEmoji);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="প্রোফাইল নির্বাচন"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl text-center">
        <img
          src="/icon.svg"
          alt="মারুফ-রুক্সির গল্প লাভ লোগো"
          className="w-16 h-16 mx-auto rounded-2xl shadow-md"
        />

        <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
          মারুফ-রুক্সির গল্প ❤️
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          চ্যাট ও কল শুরু করতে আপনার নাম নির্বাচন করুন
        </p>

        {/* Quick 1-Tap Profile Buttons for 2-Person Chat */}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onEnter('মারুফ', '❤️')}
            className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl bg-gradient-to-br from-[#0084FF] to-[#5B5FEF] text-white font-bold shadow-sm hover:opacity-95 active:scale-95 transition-all cursor-pointer"
          >
            <span className="text-2xl">❤️</span>
            <span className="text-sm">আমি মারুফ</span>
          </button>

          <button
            type="button"
            onClick={() => onEnter('রুক্সি', '🥰')}
            className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl bg-gradient-to-br from-[#A033FF] to-[#FF3B7F] text-white font-bold shadow-sm hover:opacity-95 active:scale-95 transition-all cursor-pointer"
          >
            <span className="text-2xl">🥰</span>
            <span className="text-sm">আমি রুক্সি</span>
          </button>
        </div>

        <div className="my-4 flex items-center gap-2 text-[11px] text-slate-400">
          <span className="flex-1 border-t border-slate-200 dark:border-slate-800" />
          <span>অথবা অন্য নাম লিখুন</span>
          <span className="flex-1 border-t border-slate-200 dark:border-slate-800" />
        </div>

        <form onSubmit={handleCustomSubmit} className="space-y-3">
          <div className="flex items-center justify-center gap-1.5">
            {['❤️', '😍', '🌹', '✨', '😊'].map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setSelectedEmoji(em)}
                className={`w-9 h-9 rounded-full text-lg flex items-center justify-center border cursor-pointer ${
                  selectedEmoji === em
                    ? 'border-[#0084FF] bg-[#EBF5FF] dark:bg-sky-950/50'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {em}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="আপনার নাম লিখুন..."
              className="flex-1 min-w-0 px-3.5 py-2.5 text-sm rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0084FF]"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              প্রবেশ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
