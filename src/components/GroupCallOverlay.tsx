import {
  Check,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Signal,
  UserPlus,
  Video,
  VideoOff,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {CallQualityMode, CallType, PeerInfo, RingingInvite} from '../types/chat';
import {formatCallTimer, toBanglaDigits} from '../utils/formatters';
import {QUALITY_PROFILES} from '../utils/webrtc';

interface RemoteStreamEntry {
  peerId: string;
  stream: MediaStream;
}

interface GroupCallOverlayProps {
  selfPeerId: string;
  selfName: string;
  selfAvatarEmoji: string;
  roomId: string;
  roomName: string;
  inCall: boolean;
  callType: CallType;
  muted: boolean;
  videoOff: boolean;
  qualityMode: CallQualityMode;
  localStream: MediaStream | null;
  remoteStreams: RemoteStreamEntry[];
  callPeers: PeerInfo[];
  incomingRing: RingingInvite | null;
  onAcceptRing: () => void;
  onDeclineRing: () => void;
  onToggleMute: () => void;
  onToggleVideo: () => void;
  onCycleQuality: () => void;
  onEndCall: () => void;
  onCopyInvite: (roomId: string) => void;
}

function StreamMediaView({
  stream,
  isLocal,
  showVideo,
  peerName,
  avatarEmoji,
  avatarColor,
  isMuted,
}: {
  stream: MediaStream | null;
  isLocal?: boolean;
  showVideo: boolean;
  peerName: string;
  avatarEmoji: string;
  avatarColor: string;
  isMuted?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
    if (!isLocal && audioRef.current && stream) {
      audioRef.current.srcObject = stream;
    }
  }, [stream, isLocal, showVideo]);

  const hasLiveVideoTrack =
    showVideo && stream && stream.getVideoTracks().some((t) => t.enabled);

  return (
    <div className="relative rounded-3xl overflow-hidden bg-slate-900 border border-white/10 aspect-video sm:aspect-auto sm:min-h-[240px] flex items-center justify-center">
      {!isLocal && <audio ref={audioRef} autoPlay playsInline />}

      {hasLiveVideoTrack ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={`w-full h-full object-cover ${isLocal ? 'scale-x-[-1]' : ''}`}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 p-6">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center text-3xl text-white shadow-lg ring-4 ring-white/15"
            style={{backgroundColor: avatarColor}}
          >
            {avatarEmoji || peerName.slice(0, 1)}
          </div>
          <p className="text-sm font-semibold text-white">
            {peerName} {isLocal ? '(আপনি)' : ''}
          </p>
        </div>
      )}

      {/* Participant label */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
        <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-white text-xs font-medium truncate">
          {peerName} {isLocal ? '(আপনি)' : ''}
        </span>
        {isMuted && (
          <span className="w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0">
            <MicOff className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
    </div>
  );
}

export function GroupCallOverlay({
  selfPeerId,
  selfName,
  selfAvatarEmoji,
  roomId,
  roomName,
  inCall,
  callType,
  muted,
  videoOff,
  qualityMode,
  localStream,
  remoteStreams,
  callPeers,
  incomingRing,
  onAcceptRing,
  onDeclineRing,
  onToggleMute,
  onToggleVideo,
  onCycleQuality,
  onEndCall,
  onCopyInvite,
}: GroupCallOverlayProps) {
  const [elapsed, setElapsed] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!inCall) {
      setElapsed(0);
      return;
    }
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [inCall]);

  const handleCopy = () => {
    onCopyInvite(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // Incoming Call Ringing Dialog
  if (!inCall && incomingRing) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
        role="dialog"
        aria-modal="true"
        aria-label="ইনকামিং কল"
      >
        <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-slate-900 to-slate-950 border border-white/15 p-7 text-center text-white shadow-2xl">
          <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-[#0084FF] via-[#A033FF] to-[#FF3B7F] flex items-center justify-center text-4xl shadow-lg animate-pulse">
            ❤️
          </div>
          <h3 className="mt-5 text-xl font-bold">{incomingRing.fromName}</h3>
          <p className="mt-1 text-sm text-slate-300">
            {incomingRing.roomName} ·{' '}
            {incomingRing.callType === 'video' ? 'ভিডিও কল আসছে...' : 'অডিও কল আসছে...'}
          </p>

          <div className="mt-7 flex items-center justify-center gap-8">
            <button
              type="button"
              onClick={onDeclineRing}
              className="flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <span className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center shadow-lg">
                <PhoneOff className="w-6 h-6" />
              </span>
              <span className="text-xs text-slate-300">কেটে দিন</span>
            </button>

            <button
              type="button"
              onClick={onAcceptRing}
              className="flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <span className="w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-600 flex items-center justify-center shadow-lg">
                {incomingRing.callType === 'video' ? (
                  <Video className="w-6 h-6" />
                ) : (
                  <Phone className="w-6 h-6" />
                )}
              </span>
              <span className="text-xs text-slate-300">কল ধরুন</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!inCall) return null;

  const remoteCallPeers = callPeers.filter((p) => p.peerId !== selfPeerId);
  const remoteMap = new Map(remoteStreams.map((r) => [r.peerId, r.stream]));
  const qualityProfile = QUALITY_PROFILES[qualityMode];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="লাইভ গ্রুপ কল"
    >
      {/* Top Call Bar */}
      <div className="px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 bg-black/40 border-b border-white/10">
        <div>
          <h2 className="text-sm sm:text-base font-bold flex items-center gap-2">
            <span>{roomName}</span>
            <span className="text-xs font-normal text-emerald-400 tabular-nums">
              {formatCallTimer(elapsed)}
            </span>
          </h2>
          <p className="text-xs text-slate-400">
            {toBanglaDigits(callPeers.length || 1)} জন কলে যুক্ত ·{' '}
            {qualityProfile.badgeText}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCycleQuality}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
          >
            <Signal className="w-3.5 h-3.5 text-emerald-400" />
            <span>{qualityProfile.shortLabel}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0084FF] hover:bg-[#0073E6] text-xs font-semibold cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>লিংক কপি হয়েছে</span>
              </>
            ) : (
              <>
                <UserPlus className="w-3.5 h-3.5" />
                <span>গ্রুপে ইনভাইট</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Group Video / Audio Grid */}
      <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 content-center max-w-6xl mx-auto w-full">
        <StreamMediaView
          stream={localStream}
          isLocal
          showVideo={callType === 'video' && !videoOff}
          peerName={selfName}
          avatarEmoji={selfAvatarEmoji}
          avatarColor="#0084FF"
          isMuted={muted}
        />

        {remoteCallPeers.map((peer) => (
          <StreamMediaView
            key={peer.peerId}
            stream={remoteMap.get(peer.peerId) || null}
            showVideo={peer.callType === 'video' && !peer.videoOff}
            peerName={peer.name}
            avatarEmoji={peer.avatarEmoji}
            avatarColor={peer.avatarColor}
            isMuted={peer.muted}
          />
        ))}

        {remoteCallPeers.length === 0 && (
          <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.03] p-6 flex flex-col items-center justify-center text-center min-h-[220px]">
            <p className="text-sm font-semibold text-slate-200">
              অন্যদের যোগ দেওয়ার অপেক্ষায়...
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">
              উপরের &ldquo;গ্রুপে ইনভাইট&rdquo; বাটনে ক্লিক করে লিংক পাঠালে বন্ধুরা সাথে সাথে এই কলে যোগ দিতে পারবে।
            </p>
          </div>
        )}
      </div>

      {/* Bottom Call Controls */}
      <div className="px-4 py-5 bg-black/50 border-t border-white/10 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'মাইক চালু করুন' : 'মাইক মিউট করুন'}
          className={`w-13 h-13 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            muted
              ? 'bg-white text-slate-900'
              : 'bg-white/15 hover:bg-white/25 text-white'
          }`}
        >
          {muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
        </button>

        <button
          type="button"
          onClick={onToggleVideo}
          aria-label={videoOff ? 'ক্যামেরা চালু করুন' : 'ক্যামেরা বন্ধ করুন'}
          className={`w-13 h-13 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            videoOff
              ? 'bg-white text-slate-900'
              : 'bg-white/15 hover:bg-white/25 text-white'
          }`}
        >
          {videoOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
        </button>

        <button
          type="button"
          onClick={onEndCall}
          aria-label="কল কেটে দিন"
          className="w-16 h-13 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg transition-colors cursor-pointer"
        >
          <PhoneOff className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
