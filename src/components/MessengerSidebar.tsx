import {Check, Link2, Moon, Plus, Search, Sun, UserCog} from 'lucide-react';
import {useMemo, useState} from 'react';
import {ChatRoomSummary, PeerInfo} from '../types/chat';
import {formatMessageTime, toBanglaDigits} from '../utils/formatters';

interface MessengerSidebarProps {
  selfPeerId: string;
  userName: string;
  avatarEmoji: string;
  activeRoomId: string;
  rooms: ChatRoomSummary[];
  peers: PeerInfo[];
  darkMode: boolean;
  onSelectRoom: (roomId: string) => void;
  onOpenNewRoom: () => void;
  onOpenProfile: () => void;
  onToggleDarkMode: () => void;
  onCopyInvite: (roomId: string) => void;
}

export function MessengerSidebar({
  selfPeerId,
  userName,
  avatarEmoji,
  activeRoomId,
  rooms,
  peers,
  darkMode,
  onSelectRoom,
  onOpenNewRoom,
  onOpenProfile,
  onToggleDarkMode,
  onCopyInvite,
}: MessengerSidebarProps) {
  const [search, setSearch] = useState('');
  const [copiedRoomId, setCopiedRoomId] = useState<string | null>(null);

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        (r.lastMessageText && r.lastMessageText.toLowerCase().includes(q))
    );
  }, [rooms, search]);

  const handleCopy = (roomId: string) => {
    onCopyInvite(roomId);
    setCopiedRoomId(roomId);
    setTimeout(() => setCopiedRoomId(null), 1800);
  };

  return (
    <aside className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      {/* Messenger Sidebar Header */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="মারুফ-রুক্সির গল্প"
            className="w-9 h-9 rounded-xl shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
              মারুফ-রুক্সির গল্প
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {avatarEmoji} {userName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'লাইট মোড' : 'ডার্ক মোড'}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="প্রোফাইল নাম পরিবর্তন"
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <UserCog className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenNewRoom}
            aria-label="নতুন গ্রুপ / ইনভাইট রুম"
            title="নতুন গ্রুপ বা ইনভাইট রুম তৈরি করুন"
            className="w-9 h-9 rounded-full bg-[#0084FF] text-white flex items-center justify-center hover:bg-[#0073E6] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messenger Pill Search */}
      <div className="px-4 pb-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Messenger-এ খুঁজুন..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-full bg-[#F0F2F5] dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0084FF]"
          />
        </div>
      </div>

      {/* Active Now Strip (Real Connected Peers in Room) */}
      <div className="px-4 pb-3 border-b border-slate-100 dark:border-slate-800">
        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
          সক্রিয় এখন ({toBanglaDigits(peers.length)} জন)
        </p>
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
          {peers.map((p) => {
            const isSelf = p.peerId === selfPeerId;
            return (
              <div key={p.peerId} className="flex flex-col items-center w-14 shrink-0">
                <div className="relative">
                  <div
                    className="w-11 h-11 rounded-full flex items-center justify-center text-lg text-white font-bold shadow-sm"
                    style={{backgroundColor: p.avatarColor}}
                  >
                    {p.avatarEmoji || p.name.slice(0, 1)}
                  </div>
                  <span
                    className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 ${
                      p.inCall ? 'bg-rose-500' : 'bg-emerald-500'
                    }`}
                  />
                </div>
                <span className="mt-1 text-[11px] text-slate-700 dark:text-slate-300 truncate w-full text-center">
                  {isSelf ? 'আপনি' : p.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Rooms / Chats List */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        {filteredRooms.map((room) => {
          const isActive = room.id === activeRoomId;
          return (
            <div
              key={room.id}
              className={`group flex items-center gap-3 p-2.5 rounded-2xl transition-colors ${
                isActive
                  ? 'bg-[#EBF5FF] dark:bg-sky-950/40'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectRoom(room.id)}
                className="flex-1 flex items-center gap-3 min-w-0 text-left cursor-pointer"
              >
                <div className="relative shrink-0">
                  <img
                    src="/icon.svg"
                    alt={room.name}
                    className="w-12 h-12 rounded-full shadow-sm"
                  />
                  {room.onlineCount > 0 && (
                    <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-sm truncate ${
                        isActive
                          ? 'font-bold text-[#0084FF] dark:text-sky-400'
                          : 'font-semibold text-slate-900 dark:text-white'
                      }`}
                    >
                      {room.name}
                    </p>
                    {room.lastMessageAt && (
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {formatMessageTime(room.lastMessageAt)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {room.lastMessageText || 'কথা শুরু করুন...'}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleCopy(room.id)}
                title="গ্রুপ / কল ইনভাইট লিংক কপি করুন"
                aria-label="ইনভাইট লিংক কপি"
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-white dark:hover:bg-slate-700 hover:text-[#0084FF] shrink-0 cursor-pointer"
              >
                {copiedRoomId === room.id ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Link2 className="w-4 h-4" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
