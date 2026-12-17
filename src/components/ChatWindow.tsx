import {
  ArrowLeft,
  Check,
  Mic,
  Phone,
  PhoneCall,
  SendHorizontal,
  Signal,
  Smile,
  Square,
  UserPlus,
  Video,
} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {
  ALLOWED_REACTIONS,
  CallQualityMode,
  CallType,
  ChatMessage,
  PeerInfo,
} from '../types/chat';
import {formatMessageTime, toBanglaDigits} from '../utils/formatters';
import {QUALITY_PROFILES} from '../utils/webrtc';

interface ChatWindowProps {
  selfPeerId: string;
  selfName: string;
  selfAvatarEmoji: string;
  roomId: string;
  roomName: string;
  messages: ChatMessage[];
  peers: PeerInfo[];
  callPeers: PeerInfo[];
  isSelfInCall: boolean;
  typingUsers: string[];
  qualityMode: CallQualityMode;
  onBackMobile: () => void;
  onOpenProfile: () => void;
  onSendMessage: (text: string) => void;
  onSendHeart: () => void;
  onSendVoice: (audioDataUrl: string, durationSec: number) => void;
  onReactMessage: (messageId: string, emoji: string) => void;
  onTypingChange: (isTyping: boolean) => void;
  onStartCall: (type: CallType) => void;
  onJoinActiveCall: (type: CallType) => void;
  onCycleQualityMode: () => void;
  onCopyInvite: (roomId: string) => void;
}

const QUICK_EMOJIS = ['❤️', '😘', '🥰', '😂', '🤗', '🌹', '✨', '👍'];

export function ChatWindow({
  selfPeerId,
  selfName,
  selfAvatarEmoji,
  roomId,
  roomName,
  messages,
  peers,
  callPeers,
  isSelfInCall,
  typingUsers,
  qualityMode,
  onBackMobile,
  onOpenProfile,
  onSendMessage,
  onSendHeart,
  onSendVoice,
  onReactMessage,
  onTypingChange,
  onStartCall,
  onJoinActiveCall,
  onCycleQualityMode,
  onCopyInvite,
}: ChatWindowProps) {
  const [text, setText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [activeReactionMsgId, setActiveReactionMsgId] = useState<string | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartRef = useRef<number>(0);

  const feedEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [messages.length, typingUsers.length]);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  const handleTextChange = (val: string) => {
    setText(val);
    onTypingChange(val.trim().length > 0);
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = window.setTimeout(() => {
      onTypingChange(false);
    }, 1800);
  };

  const handleSendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      onSendHeart();
      return;
    }
    onSendMessage(trimmed);
    setText('');
    setShowEmojiPicker(false);
    onTypingChange(false);
  };

  const handleCopy = () => {
    onCopyInvite(roomId);
    setInviteCopied(true);
    setTimeout(() => setInviteCopied(false), 1800);
  };

  const toggleVoiceRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          channelCount: 1,
          sampleRate: 16000,
        },
      });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      const recorder = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond: 16000, // Ultra-low-data voice note encoding
      });
      chunksRef.current = [];
      recordStartRef.current = Date.now();
      setRecordSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {type: mimeType});
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - recordStartRef.current) / 1000)
        );
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            onSendVoice(reader.result, durationSec);
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      // Mic permission denied or unavailable
    }
  };

  const activeQuality = QUALITY_PROFILES[qualityMode];

  return (
    <section className="flex flex-col h-full bg-white dark:bg-slate-950">
      {/* Messenger Chat Header */}
      <header className="px-3 sm:px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="চ্যাট তালিকায় ফিরুন"
            className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#0084FF] hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="relative shrink-0">
            <img
              src="/icon.svg"
              alt="মারুফ-রুক্সির গল্প লোগো"
              className="w-10 h-10 rounded-full shadow-sm"
            />
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />
          </div>

          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
              {roomName}
            </h2>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
              <span>{toBanglaDigits(peers.length)} জন অনলাইন</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenProfile}
                className="text-[#0084FF] dark:text-sky-400 font-semibold hover:underline cursor-pointer truncate"
              >
                {selfAvatarEmoji} {selfName} (নাম বদলান)
              </button>
            </div>
          </div>
        </div>

        {/* Call, Quality & Invite Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onCycleQualityMode}
            title={`কল কোয়ালিটি: ${activeQuality.label}`}
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <Signal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{activeQuality.shortLabel}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title="গ্রুপ কল ও চ্যাটে ইনভাইট লিংক কপি করুন"
            aria-label="ইনভাইট লিংক কপি করুন"
            className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-full bg-[#EBF5FF] dark:bg-sky-950/60 text-[#0084FF] dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {inviteCopied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="hidden sm:inline text-emerald-700 dark:text-emerald-400">
                  কপি হয়েছে
                </span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span className="hidden sm:inline">ইনভাইট</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onStartCall('audio')}
            aria-label="অডিও কল শুরু করুন"
            title="লো-ডাটা অডিও / গ্রুপ কল"
            className="w-10 h-10 rounded-full text-[#0084FF] hover:bg-[#EBF5FF] dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Phone className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onStartCall('video')}
            aria-label="ভিডিও কল শুরু করুন"
            title="লো-ডাটা ভিডিও / গ্রুপ কল"
            className="w-10 h-10 rounded-full text-[#0084FF] hover:bg-[#EBF5FF] dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Video className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Helpful 2-Person Invite Strip when alone in the room */}
      {peers.length <= 1 && (
        <div className="px-3 sm:px-5 py-2 bg-[#EBF5FF] dark:bg-sky-950/40 border-b border-sky-100 dark:border-sky-900/50 flex items-center justify-between gap-2 shrink-0">
          <p className="text-[11px] sm:text-xs text-slate-700 dark:text-slate-200 truncate">
            ২ জনে চ্যাট বা কল করতে লিংকটি অন্য ফোনে পাঠান (অন্যজন নাম দিয়ে জয়েন করবে)
          </p>
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1 rounded-full bg-[#0084FF] text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {inviteCopied ? 'কপি হয়েছে ✓' : 'লিংক কপি'}
          </button>
        </div>
      )}

      {/* Active Group Call Banner (When others are in a call) */}
      {callPeers.length > 0 && !isSelfInCall && (
        <div className="px-4 py-2.5 bg-emerald-600 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <PhoneCall className="w-4 h-4 animate-bounce shrink-0" />
            <p className="text-xs sm:text-sm font-semibold truncate">
              এই রুমে গ্রুপ কল চলছে ({toBanglaDigits(callPeers.length)} জন যুক্ত আছেন)
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onJoinActiveCall('audio')}
              className="px-3 py-1.5 rounded-full bg-white text-emerald-700 text-xs font-bold hover:bg-emerald-50 cursor-pointer whitespace-nowrap"
            >
              অডিও জয়েন
            </button>
            <button
              type="button"
              onClick={() => onJoinActiveCall('video')}
              className="px-3 py-1.5 rounded-full bg-emerald-900/60 text-white text-xs font-bold hover:bg-emerald-900/80 cursor-pointer whitespace-nowrap"
            >
              ভিডিও জয়েন
            </button>
          </div>
        </div>
      )}

      {/* Messages Feed */}
      <div
        className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-3"
        onClick={() => setActiveReactionMsgId(null)}
      >
        {messages.map((msg) => {
          if (msg.kind === 'system') {
            return (
              <div key={msg.id} className="flex justify-center my-2">
                <p className="max-w-md text-center text-xs text-slate-500 dark:text-slate-400 px-3 py-1.5">
                  {msg.text}
                </p>
              </div>
            );
          }

          const isSelf = msg.senderPeerId === selfPeerId;
          const reactionEntries = Object.entries(msg.reactions || {});

          return (
            <div
              key={msg.id}
              className={`group flex items-end gap-2 ${
                isSelf ? 'justify-end' : 'justify-start'
              }`}
            >
              {!isSelf && (
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-sm text-white shrink-0 mb-1"
                  style={{backgroundColor: msg.senderColor}}
                >
                  {msg.senderAvatarEmoji || msg.senderName.slice(0, 1)}
                </div>
              )}

              <div className={`max-w-[78%] sm:max-w-[68%] flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                {!isSelf && (
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 ml-3 mb-0.5">
                    {msg.senderName}
                  </span>
                )}

                <div className="relative flex items-center gap-1.5">
                  {isSelf && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveReactionMsgId(
                          activeReactionMsgId === msg.id ? null : msg.id
                        );
                      }}
                      aria-label="রিঅ্যাক্ট করুন"
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 w-7 h-7 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 flex items-center justify-center transition-opacity cursor-pointer"
                    >
                      <Smile className="w-4 h-4" />
                    </button>
                  )}

                  {msg.kind === 'heart' ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveReactionMsgId(
                          activeReactionMsgId === msg.id ? null : msg.id
                        );
                      }}
                      className="text-5xl leading-none select-none hover:scale-110 transition-transform cursor-pointer py-1"
                    >
                      ❤️
                    </button>
                  ) : (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveReactionMsgId(
                          activeReactionMsgId === msg.id ? null : msg.id
                        );
                      }}
                      className={`px-3.5 py-2.5 rounded-3xl text-sm leading-relaxed break-words cursor-pointer ${
                        isSelf
                          ? 'bg-gradient-to-br from-[#0084FF] via-[#7A42F4] to-[#FF3B7F] text-white rounded-br-md'
                          : 'bg-[#F0F2F5] dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-md'
                      }`}
                    >
                      {msg.kind === 'voice' && msg.audioDataUrl ? (
                        <div className="space-y-1.5 min-w-[200px]">
                          <p className="text-xs font-semibold opacity-90">{msg.text}</p>
                          <audio
                            controls
                            src={msg.audioDataUrl}
                            className="h-8 w-full max-w-[230px]"
                          />
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      )}
                    </div>
                  )}

                  {!isSelf && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveReactionMsgId(
                          activeReactionMsgId === msg.id ? null : msg.id
                        );
                      }}
                      aria-label="রিঅ্যাক্ট করুন"
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 w-7 h-7 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 flex items-center justify-center transition-opacity cursor-pointer"
                    >
                      <Smile className="w-4 h-4" />
                    </button>
                  )}

                  {/* Floating Reaction Picker */}
                  {activeReactionMsgId === msg.id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute -top-11 z-20 flex items-center gap-1 px-2 py-1 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg ${
                        isSelf ? 'right-0' : 'left-0'
                      }`}
                    >
                      {ALLOWED_REACTIONS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            onReactMessage(msg.id, emoji);
                            setActiveReactionMsgId(null);
                          }}
                          className="w-7 h-7 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center text-base hover:scale-125 transition-transform cursor-pointer"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Reaction Badges & Time */}
                <div className="flex items-center gap-2 mt-1 px-1">
                  {reactionEntries.length > 0 && (
                    <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full px-2 py-0.5 shadow-xs text-[11px]">
                      {reactionEntries.map(([emoji, names]) => (
                        <span key={emoji} title={names.join(', ')}>
                          {emoji}
                          {names.length > 1 ? toBanglaDigits(names.length) : ''}
                        </span>
                      ))}
                    </div>
                  )}
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pl-10">
            <span className="inline-flex gap-1 px-3 py-2 rounded-2xl bg-[#F0F2F5] dark:bg-slate-800">
              <span>{typingUsers.join(', ')} লিখছে...</span>
            </span>
          </div>
        )}

        <div ref={feedEndRef} />
      </div>

      {/* Quick Emoji Picker Bar */}
      {showEmojiPicker && (
        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => setText((prev) => prev + emoji)}
              className="w-9 h-9 rounded-full hover:bg-white dark:hover:bg-slate-800 flex items-center justify-center text-xl cursor-pointer shrink-0"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Bottom Messenger Composer */}
      <form
        onSubmit={handleSendSubmit}
        className="px-3 sm:px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2 shrink-0"
      >
        <button
          type="button"
          onClick={toggleVoiceRecording}
          aria-label={isRecording ? 'ভয়েস পাঠানো বন্ধ ও সেন্ড করুন' : 'ভয়েস মেসেজ রেকর্ড করুন'}
          title="লো-ডাটা ভয়েস মেসেজ"
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
            isRecording
              ? 'bg-rose-600 text-white animate-pulse'
              : 'text-[#0084FF] hover:bg-[#EBF5FF] dark:hover:bg-slate-800'
          }`}
        >
          {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-5 h-5" />}
        </button>

        <button
          type="button"
          onClick={() => setShowEmojiPicker((v) => !v)}
          aria-label="ইমুজি বাছাই করুন"
          className="w-10 h-10 rounded-full text-[#0084FF] hover:bg-[#EBF5FF] dark:hover:bg-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Smile className="w-5 h-5" />
        </button>

        {isRecording ? (
          <div className="flex-1 px-4 py-2 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm font-semibold flex items-center justify-between">
            <span>ভয়েস রেকর্ড হচ্ছে... (আবার ট্যাপ করলে সেন্ড হবে)</span>
            <span className="tabular-nums">{toBanglaDigits(recordSeconds)} সে.</span>
          </div>
        ) : (
          <input
            type="text"
            value={text}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder="Aa · মেসেজ লিখুন..."
            className="flex-1 min-w-0 px-4 py-2.5 text-sm rounded-full bg-[#F0F2F5] dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0084FF]"
          />
        )}

        <button
          type="submit"
          aria-label={text.trim() ? 'মেসেজ পাঠান' : 'লাভ ইমুজি পাঠান'}
          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 hover:bg-[#EBF5FF] dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {text.trim() ? (
            <SendHorizontal className="w-5 h-5 text-[#0084FF]" />
          ) : (
            <span className="text-xl leading-none">❤️</span>
          )}
        </button>
      </form>
    </section>
  );
}
