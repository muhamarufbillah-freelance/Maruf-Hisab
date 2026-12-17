import {X} from 'lucide-react';
import React, {useState} from 'react';

interface ProfileRoomModalProps {
  mode: 'profile' | 'new_room' | null;
  currentName: string;
  currentEmoji: string;
  onClose: () => void;
  onSaveProfile: (name: string, emoji: string) => void;
  onCreateRoom: (roomName: string) => void;
}

const LOVE_AVATARS = ['❤️', '😍', '🥰', '🌹', '🦋', '✨', '😊', '💕'];

export function ProfileRoomModal({
  mode,
  currentName,
  currentEmoji,
  onClose,
  onSaveProfile,
  onCreateRoom,
}: ProfileRoomModalProps) {
  const [name, setName] = useState(currentName);
  const [emoji, setEmoji] = useState(currentEmoji);
  const [roomName, setRoomName] = useState('');

  if (!mode) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'profile') {
      const trimmed = name.trim();
      if (!trimmed) return;
      onSaveProfile(trimmed, emoji);
      onClose();
    } else {
      const trimmed = roomName.trim();
      if (!trimmed) return;
      onCreateRoom(trimmed);
      setRoomName('');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            {mode === 'profile'
              ? 'আপনার নাম ও লাভ আইকন'
              : 'নতুন গ্রুপ / ইনভাইট রুম তৈরি'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-9 h-9 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'profile' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                  প্রোফাইল আইকন বাছাই করুন
                </label>
                <div className="flex flex-wrap gap-2">
                  {LOVE_AVATARS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setEmoji(item)}
                      className={`w-11 h-11 rounded-full text-xl flex items-center justify-center border transition-all cursor-pointer ${
                        emoji === item
                          ? 'border-[#0084FF] bg-[#EBF5FF] dark:bg-sky-950/60 scale-110'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-name-input"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  আপনার নাম (যেমন: মারুফ, রুক্সি...)
                </label>
                <input
                  id="profile-name-input"
                  type="text"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="আপনার নাম লিখুন..."
                  className="w-full px-4 py-2.5 text-sm rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0084FF]"
                />
              </div>
            </>
          ) : (
            <div>
              <label
                htmlFor="new-room-input"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
              >
                গ্রুপ বা প্রাইভেট রুমের নাম
              </label>
              <input
                id="new-room-input"
                type="text"
                autoFocus
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="যেমন: রাতের আড্ডা ❤️ বা ফ্যামিলি কল"
                className="w-full px-4 py-2.5 text-sm rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0084FF]"
              />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                রুম তৈরি করার পর ইনভাইট লিংক শেয়ার করলেই যে কেউ গ্রুপ চ্যাট ও গ্রুপ কলে যুক্ত হতে পারবে।
              </p>
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-2xl bg-gradient-to-r from-[#0084FF] to-[#A033FF] text-white text-sm font-bold hover:opacity-95 transition-opacity cursor-pointer"
          >
            {mode === 'profile' ? 'সেভ করুন' : 'রুম তৈরি করুন'}
          </button>
        </form>
      </div>
    </div>
  );
}
