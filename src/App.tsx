import {useCallback, useEffect, useRef, useState} from 'react';
import {ChatWindow} from './components/ChatWindow';
import {GroupCallOverlay} from './components/GroupCallOverlay';
import {MessengerSidebar} from './components/MessengerSidebar';
import {ProfileRoomModal} from './components/ProfileRoomModal';
import {TopDownloadBanner} from './components/TopDownloadBanner';
import {WelcomeEntryModal} from './components/WelcomeEntryModal';
import {
  CallQualityMode,
  CallType,
  ChatMessage,
  ChatRoomSummary,
  PeerInfo,
  RingingInvite,
} from './types/chat';
import {
  RTC_CONFIG,
  applyBitrateToPeerConnection,
  getMediaConstraints,
  tuneSDPForQuality,
} from './utils/webrtc';

interface LocalPrefs {
  userName: string;
  avatarEmoji: string;
  darkMode: boolean;
  qualityMode: CallQualityMode;
}

const PREFS_KEY = 'maruf_ruksi_golpo_prefs_v1';
const TAB_IDENTITY_KEY = 'maruf_ruksi_tab_identity_v1';

function loadPrefs(): LocalPrefs & {hasIdentity: boolean} {
  let darkMode = false;
  let qualityMode: CallQualityMode = 'ultra_low';
  let savedName = 'মারুফ';
  let savedEmoji = '❤️';

  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalPrefs>;
      darkMode = Boolean(parsed.darkMode);
      if (parsed.qualityMode === 'balanced' || parsed.qualityMode === 'hd') {
        qualityMode = parsed.qualityMode;
      }
      if (parsed.userName) savedName = parsed.userName;
      if (parsed.avatarEmoji) savedEmoji = parsed.avatarEmoji;
    }
  } catch {
    // ignore
  }

  try {
    const tabRaw = sessionStorage.getItem(TAB_IDENTITY_KEY);
    if (tabRaw) {
      const tabParsed = JSON.parse(tabRaw) as {userName?: string; avatarEmoji?: string};
      if (tabParsed.userName) {
        return {
          userName: tabParsed.userName,
          avatarEmoji: tabParsed.avatarEmoji || '❤️',
          darkMode,
          qualityMode,
          hasIdentity: true,
        };
      }
    }
  } catch {
    // ignore
  }

  return {
    userName: savedName,
    avatarEmoji: savedEmoji,
    darkMode,
    qualityMode,
    hasIdentity: false,
  };
}

function getInitialRoomFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const r = params.get('room');
    if (r && r.trim().length >= 2) return r.trim();
  } catch {
    // ignore
  }
  return 'maruf-ruksi';
}

export default function App() {
  const initialLoaded = loadPrefs();
  const [prefs, setPrefs] = useState<LocalPrefs>({
    userName: initialLoaded.userName,
    avatarEmoji: initialLoaded.avatarEmoji,
    darkMode: initialLoaded.darkMode,
    qualityMode: initialLoaded.qualityMode,
  });
  const [needsWelcome, setNeedsWelcome] = useState<boolean>(!initialLoaded.hasIdentity);
  const [modalMode, setModalMode] = useState<'profile' | 'new_room' | null>(null);
  const [showMobileChat, setShowMobileChat] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Server-synced chat state
  const [selfPeerId, setSelfPeerId] = useState('');
  const [activeRoomId, setActiveRoomId] = useState<string>(() => getInitialRoomFromUrl());
  const [activeRoomName, setActiveRoomName] = useState('মারুফ ও রুক্সির গল্প ❤️');
  const [rooms, setRooms] = useState<ChatRoomSummary[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [peers, setPeers] = useState<PeerInfo[]>([]);
  const [callPeers, setCallPeers] = useState<PeerInfo[]>([]);
  const [typingMap, setTypingMap] = useState<Record<string, string>>({});

  // Call & WebRTC state
  const [inCall, setInCall] = useState(false);
  const [callType, setCallType] = useState<CallType>('audio');
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [incomingRing, setIncomingRing] = useState<RingingInvite | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<
    Array<{peerId: string; stream: MediaStream}>
  >([]);

  // Refs for WebSocket & WebRTC lifecycle
  const wsRef = useRef<WebSocket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const selfPeerIdRef = useRef<string>('');
  const inCallRef = useRef<boolean>(false);
  const qualityModeRef = useRef<CallQualityMode>(prefs.qualityMode);
  const activeRoomRef = useRef<string>(activeRoomId);
  const prefsRef = useRef<LocalPrefs>(prefs);

  useEffect(() => {
    prefsRef.current = prefs;
    qualityModeRef.current = prefs.qualityMode;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
    const root = document.documentElement;
    if (prefs.darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [prefs]);

  useEffect(() => {
    activeRoomRef.current = activeRoomId;
  }, [activeRoomId]);

  useEffect(() => {
    inCallRef.current = inCall;
  }, [inCall]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  }, []);

  const sendWS = useCallback((event: string, data: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({event, data}));
    }
  }, []);

  const cleanupPeerConnection = useCallback((peerId: string) => {
    const pc = pcsRef.current.get(peerId);
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.close();
      pcsRef.current.delete(peerId);
    }
    pendingIceRef.current.delete(peerId);
    setRemoteStreams((prev) => prev.filter((item) => item.peerId !== peerId));
  }, []);

  const cleanupAllCallResources = useCallback(() => {
    for (const peerId of pcsRef.current.keys()) {
      cleanupPeerConnection(peerId);
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    setLocalStream(null);
    setRemoteStreams([]);
  }, [cleanupPeerConnection]);

  const createPeerConnection = useCallback(
    (remotePeerId: string): RTCPeerConnection => {
      const existing = pcsRef.current.get(remotePeerId);
      if (existing) return existing;

      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcsRef.current.set(remotePeerId, pc);

      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          pc.addTrack(track, localStreamRef.current);
        }
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          sendWS('webrtc:signal', {
            targetPeerId: remotePeerId,
            signalType: 'ice',
            payload: ev.candidate.toJSON(),
          });
        }
      };

      pc.ontrack = (ev) => {
        const stream = ev.streams[0];
        if (!stream) return;
        setRemoteStreams((prev) => {
          const exists = prev.some((item) => item.peerId === remotePeerId);
          if (exists) {
            return prev.map((item) =>
              item.peerId === remotePeerId ? {peerId: remotePeerId, stream} : item
            );
          }
          return [...prev, {peerId: remotePeerId, stream}];
        });
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          void applyBitrateToPeerConnection(pc, qualityModeRef.current);
        }
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          cleanupPeerConnection(remotePeerId);
        }
      };

      return pc;
    },
    [sendWS, cleanupPeerConnection]
  );

  const handleWebRTCSignal = useCallback(
    async (
      fromPeerId: string,
      signalType: 'offer' | 'answer' | 'ice',
      payload: unknown
    ) => {
      if (!inCallRef.current || !localStreamRef.current) return;

      const pc = createPeerConnection(fromPeerId);

      try {
        if (signalType === 'offer') {
          const desc = payload as RTCSessionDescriptionInit;
          await pc.setRemoteDescription(new RTCSessionDescription(desc));

          const queued = pendingIceRef.current.get(fromPeerId) || [];
          for (const cand of queued) {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          }
          pendingIceRef.current.delete(fromPeerId);

          const answer = await pc.createAnswer();
          const tunedSdp = answer.sdp
            ? tuneSDPForQuality(answer.sdp, qualityModeRef.current)
            : answer.sdp;
          const tunedAnswer: RTCSessionDescriptionInit = {
            type: answer.type,
            sdp: tunedSdp,
          };
          await pc.setLocalDescription(tunedAnswer);
          sendWS('webrtc:signal', {
            targetPeerId: fromPeerId,
            signalType: 'answer',
            payload: tunedAnswer,
          });
          await applyBitrateToPeerConnection(pc, qualityModeRef.current);
        } else if (signalType === 'answer') {
          const desc = payload as RTCSessionDescriptionInit;
          await pc.setRemoteDescription(new RTCSessionDescription(desc));

          const queued = pendingIceRef.current.get(fromPeerId) || [];
          for (const cand of queued) {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          }
          pendingIceRef.current.delete(fromPeerId);
          await applyBitrateToPeerConnection(pc, qualityModeRef.current);
        } else if (signalType === 'ice') {
          const cand = payload as RTCIceCandidateInit;
          if (pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          } else {
            const list = pendingIceRef.current.get(fromPeerId) || [];
            list.push(cand);
            pendingIceRef.current.set(fromPeerId, list);
          }
        }
      } catch {
        // Ignore transient signaling race errors
      }
    },
    [createPeerConnection, sendWS]
  );

  const syncCallPeerConnections = useCallback(
    async (activeCallPeers: PeerInfo[]) => {
      if (!inCallRef.current || !localStreamRef.current) return;
      const myId = selfPeerIdRef.current;
      const remoteIds = new Set(
        activeCallPeers.filter((p) => p.peerId !== myId).map((p) => p.peerId)
      );

      for (const existingId of Array.from(pcsRef.current.keys())) {
        if (!remoteIds.has(existingId)) {
          cleanupPeerConnection(existingId);
        }
      }

      for (const remoteId of remoteIds) {
        if (!pcsRef.current.has(remoteId) && myId < remoteId) {
          const pc = createPeerConnection(remoteId);
          try {
            const offer = await pc.createOffer();
            const tunedSdp = offer.sdp
              ? tuneSDPForQuality(offer.sdp, qualityModeRef.current)
              : offer.sdp;
            const tunedOffer: RTCSessionDescriptionInit = {
              type: offer.type,
              sdp: tunedSdp,
            };
            await pc.setLocalDescription(tunedOffer);
            sendWS('webrtc:signal', {
              targetPeerId: remoteId,
              signalType: 'offer',
              payload: tunedOffer,
            });
          } catch {
            // ignore offer failure
          }
        }
      }
    },
    [cleanupPeerConnection, createPeerConnection, sendWS]
  );

  // Connect & auto-reconnect WebSocket
  useEffect(() => {
    let disposed = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (disposed) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            event: 'room:join',
            data: {
              roomId: activeRoomRef.current,
              userName: prefsRef.current.userName,
              avatarEmoji: prefsRef.current.avatarEmoji,
            },
          })
        );
      };

      ws.onmessage = (ev) => {
        let parsed: {event?: string; data?: Record<string, unknown>};
        try {
          parsed = JSON.parse(ev.data as string) as {
            event?: string;
            data?: Record<string, unknown>;
          };
        } catch {
          return;
        }
        const event = parsed.event;
        const data = parsed.data || {};

        if (event === 'session:ready') {
          const id = String(data.selfPeerId || '');
          selfPeerIdRef.current = id;
          setSelfPeerId(id);

          const roomObj = data.room as {id: string; name: string};
          setActiveRoomId(roomObj.id);
          setActiveRoomName(roomObj.name);
          setRooms((data.roomsList as ChatRoomSummary[]) || []);
          setMessages((data.messages as ChatMessage[]) || []);
          setPeers((data.peers as PeerInfo[]) || []);
          const nextCallPeers = (data.callPeers as PeerInfo[]) || [];
          setCallPeers(nextCallPeers);
          setTypingMap({});
        } else if (event === 'room:updated') {
          setRooms((data.roomsList as ChatRoomSummary[]) || []);
        } else if (event === 'peers:updated') {
          setPeers((data.peers as PeerInfo[]) || []);
        } else if (event === 'chat:message') {
          const incoming = data.message as ChatMessage;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        } else if (event === 'chat:reaction') {
          const messageId = String(data.messageId || '');
          const reactions = (data.reactions as Record<string, string[]>) || {};
          setMessages((prev) =>
            prev.map((m) => (m.id === messageId ? {...m, reactions} : m))
          );
        } else if (event === 'chat:typing') {
          const peerId = String(data.peerId || '');
          const name = String(data.userName || '');
          const isTyping = Boolean(data.isTyping);
          setTypingMap((prev) => {
            const next = {...prev};
            if (isTyping) next[peerId] = name;
            else delete next[peerId];
            return next;
          });
        } else if (event === 'call:ringing') {
          if (!inCallRef.current) {
            setIncomingRing(data as unknown as RingingInvite);
          }
        } else if (event === 'call:participants') {
          const list = (data.callPeers as PeerInfo[]) || [];
          setCallPeers(list);
          void syncCallPeerConnections(list);
          if (list.length === 0) {
            setIncomingRing(null);
          }
        } else if (event === 'call:peer_left') {
          const peerId = String(data.peerId || '');
          cleanupPeerConnection(peerId);
        } else if (event === 'webrtc:signal') {
          void handleWebRTCSignal(
            String(data.fromPeerId || ''),
            data.signalType as 'offer' | 'answer' | 'ice',
            data.payload
          );
        }
      };

      ws.onclose = () => {
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, 2000);
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
      cleanupAllCallResources();
    };
  }, [cleanupAllCallResources, cleanupPeerConnection, handleWebRTCSignal, syncCallPeerConnections]);

  // Subtle synthesized ringtone while incomingRing is active
  useEffect(() => {
    if (!incomingRing) return;
    let ctx: AudioContext | null = null;
    const playTone = () => {
      try {
        ctx = ctx || new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime);
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.16);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.46);
      } catch {
        // Autoplay may be blocked before user gesture
      }
    };
    playTone();
    const timer = window.setInterval(playTone, 2200);
    return () => {
      window.clearInterval(timer);
      ctx?.close().catch(() => {});
    };
  }, [incomingRing]);

  const startOrJoinCall = async (type: CallType, isJoining: boolean) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(
        getMediaConstraints(type, prefs.qualityMode)
      );
      localStreamRef.current = stream;
      setLocalStream(stream);
      setCallType(type);
      setMuted(false);
      setVideoOff(type === 'audio');
      setInCall(true);
      inCallRef.current = true;
      setIncomingRing(null);

      sendWS(isJoining ? 'call:join' : 'call:start', {callType: type});
      sendWS('call:media_state', {
        muted: false,
        videoOff: type === 'audio',
        lowDataMode: prefs.qualityMode,
      });
    } catch {
      showToast('কল করার জন্য মাইক্রোফোন / ক্যামেরার অনুমতি দিন');
    }
  };

  const handleEndCall = () => {
    setInCall(false);
    inCallRef.current = false;
    cleanupAllCallResources();
    sendWS('call:leave', {});
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    sendWS('call:media_state', {
      muted: nextMuted,
      videoOff,
      lowDataMode: prefs.qualityMode,
    });
  };

  const handleToggleVideo = async () => {
    if (callType === 'audio' && videoOff) {
      try {
        const camStream = await navigator.mediaDevices.getUserMedia({
          video: getMediaConstraints('video', prefs.qualityMode).video,
        });
        const videoTrack = camStream.getVideoTracks()[0];
        if (videoTrack && localStreamRef.current) {
          localStreamRef.current.addTrack(videoTrack);
          setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
          for (const pc of pcsRef.current.values()) {
            pc.addTrack(videoTrack, localStreamRef.current);
          }
          setCallType('video');
          setVideoOff(false);
          sendWS('call:media_state', {
            muted,
            videoOff: false,
            lowDataMode: prefs.qualityMode,
          });
          return;
        }
      } catch {
        showToast('ক্যামেরা চালু করা যায়নি');
        return;
      }
    }

    const nextOff = !videoOff;
    setVideoOff(nextOff);
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !nextOff;
    });
    sendWS('call:media_state', {
      muted,
      videoOff: nextOff,
      lowDataMode: prefs.qualityMode,
    });
  };

  const handleCycleQualityMode = async () => {
    const order: CallQualityMode[] = ['ultra_low', 'balanced', 'hd'];
    const idx = order.indexOf(prefs.qualityMode);
    const nextMode = order[(idx + 1) % order.length];
    setPrefs((prev) => ({...prev, qualityMode: nextMode}));
    qualityModeRef.current = nextMode;

    for (const pc of pcsRef.current.values()) {
      await applyBitrateToPeerConnection(pc, nextMode);
    }
    if (inCall) {
      sendWS('call:media_state', {
        muted,
        videoOff,
        lowDataMode: nextMode,
      });
    }
    const label =
      nextMode === 'ultra_low'
        ? 'আল্ট্রা লো-ডাটা মোড চালু (~১৮ kbps)'
        : nextMode === 'balanced'
        ? 'সাধারণ ডাটা মোড চালু'
        : 'HD কোয়ালিটি চালু';
    showToast(label);
  };

  const handleSelectRoom = (roomId: string) => {
    if (inCall) handleEndCall();
    setActiveRoomId(roomId);
    activeRoomRef.current = roomId;
    setShowMobileChat(true);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('room', roomId);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
    sendWS('room:join', {
      roomId,
      userName: prefs.userName,
      avatarEmoji: prefs.avatarEmoji,
    });
  };

  const handleCreateRoom = (roomName: string) => {
    if (inCall) handleEndCall();
    const roomId = `golpo-${Math.random().toString(36).slice(2, 7)}`;
    setActiveRoomId(roomId);
    activeRoomRef.current = roomId;
    setShowMobileChat(true);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('room', roomId);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
    sendWS('room:create', {
      roomId,
      roomName,
      userName: prefs.userName,
      avatarEmoji: prefs.avatarEmoji,
    });
    showToast(`"${roomName}" তৈরি হয়েছে — ইনভাইট লিংক শেয়ার করুন`);
  };

  const handleSaveProfile = (name: string, emoji: string) => {
    setPrefs((prev) => ({...prev, userName: name, avatarEmoji: emoji}));
    setNeedsWelcome(false);
    try {
      sessionStorage.setItem(
        TAB_IDENTITY_KEY,
        JSON.stringify({userName: name, avatarEmoji: emoji})
      );
    } catch {
      // ignore
    }
    sendWS('room:join', {
      roomId: activeRoomId,
      userName: name,
      avatarEmoji: emoji,
    });
    showToast(`স্বাগতম ${emoji} ${name}!`);
  };

  const handleCopyInvite = async (roomId: string) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('room', roomId);
      await navigator.clipboard.writeText(url.toString());
      showToast('ইনভাইট লিংক কপি হয়েছে! বন্ধুদের পাঠিয়ে দিন ❤️');
    } catch {
      showToast(`রুম কোড: ${roomId}`);
    }
  };

  const typingUsers = Object.values(typingMap);

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top App Download Bar */}
      <TopDownloadBanner />

      {/* Main Messenger 2-Pane Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Sidebar: Chats & Online Active Now */}
        <div
          className={`${
            showMobileChat ? 'hidden md:block' : 'block'
          } w-full md:w-80 lg:w-96 h-full shrink-0`}
        >
          <MessengerSidebar
            selfPeerId={selfPeerId}
            userName={prefs.userName}
            avatarEmoji={prefs.avatarEmoji}
            activeRoomId={activeRoomId}
            rooms={rooms}
            peers={peers}
            darkMode={prefs.darkMode}
            onSelectRoom={handleSelectRoom}
            onOpenNewRoom={() => setModalMode('new_room')}
            onOpenProfile={() => setModalMode('profile')}
            onToggleDarkMode={() =>
              setPrefs((prev) => ({...prev, darkMode: !prev.darkMode}))
            }
            onCopyInvite={handleCopyInvite}
          />
        </div>

        {/* Right / Main Messenger Chat Panel */}
        <div
          className={`${
            showMobileChat ? 'block' : 'hidden md:block'
          } flex-1 min-w-0 h-full`}
        >
          <ChatWindow
            selfPeerId={selfPeerId}
            selfName={prefs.userName}
            selfAvatarEmoji={prefs.avatarEmoji}
            roomId={activeRoomId}
            roomName={activeRoomName}
            messages={messages}
            peers={peers}
            callPeers={callPeers}
            isSelfInCall={inCall}
            typingUsers={typingUsers}
            qualityMode={prefs.qualityMode}
            onBackMobile={() => setShowMobileChat(false)}
            onOpenProfile={() => setModalMode('profile')}
            onSendMessage={(msgText) =>
              sendWS('chat:send', {
                id: crypto.randomUUID(),
                kind: 'text',
                text: msgText,
              })
            }
            onSendHeart={() =>
              sendWS('chat:send', {
                id: crypto.randomUUID(),
                kind: 'heart',
                text: '❤️',
              })
            }
            onSendVoice={(audioDataUrl, durationSec) =>
              sendWS('chat:send', {
                id: crypto.randomUUID(),
                kind: 'voice',
                audioDataUrl,
                durationSec,
              })
            }
            onReactMessage={(messageId, emoji) =>
              sendWS('chat:react', {messageId, emoji})
            }
            onTypingChange={(isTyping) => sendWS('chat:typing', {isTyping})}
            onStartCall={(type) => void startOrJoinCall(type, false)}
            onJoinActiveCall={(type) => void startOrJoinCall(type, true)}
            onCycleQualityMode={() => void handleCycleQualityMode()}
            onCopyInvite={handleCopyInvite}
          />
        </div>
      </div>

      {/* Group Audio/Video Call & Ringing Overlay */}
      <GroupCallOverlay
        selfPeerId={selfPeerId}
        selfName={prefs.userName}
        selfAvatarEmoji={prefs.avatarEmoji}
        roomId={activeRoomId}
        roomName={activeRoomName}
        inCall={inCall}
        callType={callType}
        muted={muted}
        videoOff={videoOff}
        qualityMode={prefs.qualityMode}
        localStream={localStream}
        remoteStreams={remoteStreams}
        callPeers={callPeers}
        incomingRing={incomingRing}
        onAcceptRing={() => {
          if (incomingRing) {
            void startOrJoinCall(incomingRing.callType, true);
          }
        }}
        onDeclineRing={() => setIncomingRing(null)}
        onToggleMute={handleToggleMute}
        onToggleVideo={() => void handleToggleVideo()}
        onCycleQuality={() => void handleCycleQualityMode()}
        onEndCall={handleEndCall}
        onCopyInvite={handleCopyInvite}
      />

      {/* Profile / New Room Modal */}
      <ProfileRoomModal
        mode={modalMode}
        currentName={prefs.userName}
        currentEmoji={prefs.avatarEmoji}
        onClose={() => setModalMode(null)}
        onSaveProfile={handleSaveProfile}
        onCreateRoom={handleCreateRoom}
      />

      {/* Welcome 2-Person Name Entry Modal */}
      <WelcomeEntryModal
        isOpen={needsWelcome}
        onEnter={(name, emoji) => handleSaveProfile(name, emoji)}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-lg pointer-events-none">
          {toast}
        </div>
      )}
    </div>
  );
}
