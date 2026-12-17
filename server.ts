import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import {WebSocket, WebSocketServer} from 'ws';

type CallType = 'audio' | 'video';
type CallQualityMode = 'ultra_low' | 'balanced' | 'hd';

interface StoredMessage {
  id: string;
  roomId: string;
  senderPeerId: string;
  senderName: string;
  senderAvatarEmoji: string;
  senderColor: string;
  kind: 'text' | 'voice' | 'heart' | 'system';
  text: string;
  audioDataUrl?: string;
  durationSec?: number;
  reactions: Record<string, string[]>;
  createdAt: number;
}

interface StoredRoom {
  id: string;
  name: string;
  createdAt: number;
  messages: StoredMessage[];
}

interface ConnectedClient {
  ws: WebSocket;
  peerId: string;
  name: string;
  avatarEmoji: string;
  avatarColor: string;
  roomId: string;
  inCall: boolean;
  callType: CallType;
  muted: boolean;
  videoOff: boolean;
  lowDataMode: CallQualityMode;
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.resolve(DATA_DIR, 'chat-store.json');
const MAX_MESSAGES_PER_ROOM = 150;
const ALLOWED_REACTIONS = new Set(['❤️', '👍', '😂', '😮', '😢', '🙏']);
const AVATAR_COLORS = ['#0084FF', '#A033FF', '#FF3B7F', '#0EA5E9', '#10B981', '#F59E0B'];

const DEFAULT_ROOMS: Array<{id: string; name: string; welcome: string}> = [
  {
    id: 'maruf-ruksi',
    name: 'মারুফ ও রুক্সির গল্প ❤️',
    welcome: 'মারুফ-রুক্সির গল্প চ্যাট রুমে স্বাগতম! কথা বলুন, ভয়েস পাঠান বা লো-ডাটা কল শুরু করুন।',
  },
  {
    id: 'family-adda',
    name: 'প্রিয়জন ও বন্ধুদের আড্ডা 💬',
    welcome: 'এই রুমে সবাইকে ইনভাইট লিংক পাঠিয়ে গ্রুপ ভয়েস বা ভিডিও কল করতে পারবেন।',
  },
];

function sanitizeRoomId(raw: unknown): string {
  if (typeof raw !== 'string') return 'maruf-ruksi';
  const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 48);
  return cleaned.length >= 2 ? cleaned : 'maruf-ruksi';
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function loadRoomsFromDisk(): Map<string, StoredRoom> {
  const map = new Map<string, StoredRoom>();
  try {
    if (STORE_FILE.startsWith(DATA_DIR + path.sep) && fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as StoredRoom[];
      if (Array.isArray(parsed)) {
        for (const r of parsed) {
          if (r && typeof r.id === 'string' && Array.isArray(r.messages)) {
            map.set(r.id, r);
          }
        }
      }
    }
  } catch {
    // Start fresh if store is unreadable
  }

  for (const def of DEFAULT_ROOMS) {
    if (!map.has(def.id)) {
      map.set(def.id, {
        id: def.id,
        name: def.name,
        createdAt: Date.now(),
        messages: [
          {
            id: `sys-${def.id}`,
            roomId: def.id,
            senderPeerId: 'system',
            senderName: 'মারুফ-রুক্সির গল্প',
            senderAvatarEmoji: '❤️',
            senderColor: '#FF3B7F',
            kind: 'system',
            text: def.welcome,
            reactions: {},
            createdAt: Date.now(),
          },
        ],
      });
    }
  }
  return map;
}

function persistRoomsToDisk(rooms: Map<string, StoredRoom>): void {
  try {
    if (!STORE_FILE.startsWith(DATA_DIR + path.sep)) return;
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, {recursive: true});
    }
    const payload = JSON.stringify(Array.from(rooms.values()));
    fs.writeFileSync(STORE_FILE, payload, 'utf-8');
  } catch {
    // Ignore disk write issues in read-only environments
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  const rooms = loadRoomsFromDisk();
  const clients = new Map<string, ConnectedClient>();

  function getOrCreateRoom(roomId: string, customName?: string): StoredRoom {
    const cleanId = sanitizeRoomId(roomId);
    let room = rooms.get(cleanId);
    if (!room) {
      const displayName = sanitizeText(customName, 60) || `গ্রুপ রুম (${cleanId})`;
      room = {
        id: cleanId,
        name: displayName,
        createdAt: Date.now(),
        messages: [
          {
            id: `sys-${cleanId}-${Date.now()}`,
            roomId: cleanId,
            senderPeerId: 'system',
            senderName: 'মারুফ-রুক্সির গল্প',
            senderAvatarEmoji: '❤️',
            senderColor: '#A033FF',
            kind: 'system',
            text: `"${displayName}" রুম তৈরি হয়েছে। ইনভাইট লিংক শেয়ার করে বন্ধুদের ডাকুন!`,
            reactions: {},
            createdAt: Date.now(),
          },
        ],
      };
      rooms.set(cleanId, room);
      persistRoomsToDisk(rooms);
    }
    return room;
  }

  function getRoomPeers(roomId: string) {
    const list: Array<{
      peerId: string;
      name: string;
      avatarEmoji: string;
      avatarColor: string;
      inCall: boolean;
      callType: CallType;
      muted: boolean;
      videoOff: boolean;
      lowDataMode: CallQualityMode;
    }> = [];
    for (const c of clients.values()) {
      if (c.roomId === roomId) {
        list.push({
          peerId: c.peerId,
          name: c.name,
          avatarEmoji: c.avatarEmoji,
          avatarColor: c.avatarColor,
          inCall: c.inCall,
          callType: c.callType,
          muted: c.muted,
          videoOff: c.videoOff,
          lowDataMode: c.lowDataMode,
        });
      }
    }
    return list;
  }

  function getRoomsSummary() {
    const counts = new Map<string, number>();
    for (const c of clients.values()) {
      counts.set(c.roomId, (counts.get(c.roomId) || 0) + 1);
    }
    return Array.from(rooms.values())
      .map((r) => {
        const last = r.messages[r.messages.length - 1];
        return {
          id: r.id,
          name: r.name,
          onlineCount: counts.get(r.id) || 0,
          lastMessageText: last ? last.text : '',
          lastMessageAt: last ? last.createdAt : r.createdAt,
        };
      })
      .sort((a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0));
  }

  function sendJson(ws: WebSocket, event: string, data: unknown) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({event, data}));
    }
  }

  function broadcastToRoom(roomId: string, event: string, data: unknown, exceptPeerId?: string) {
    for (const c of clients.values()) {
      if (c.roomId === roomId && c.peerId !== exceptPeerId) {
        sendJson(c.ws, event, data);
      }
    }
  }

  function broadcastToAll(event: string, data: unknown) {
    for (const c of clients.values()) {
      sendJson(c.ws, event, data);
    }
  }

  app.get('/api/health', (_req, res) => {
    res.json({ok: true, rooms: rooms.size, connectedPeers: clients.size});
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({rooms: getRoomsSummary()});
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({server, path: '/ws'});

  wss.on('connection', (ws) => {
    const peerId = crypto.randomUUID();
    const defaultColor = AVATAR_COLORS[clients.size % AVATAR_COLORS.length];

    const client: ConnectedClient = {
      ws,
      peerId,
      name: 'অতিথি',
      avatarEmoji: '❤️',
      avatarColor: defaultColor,
      roomId: 'maruf-ruksi',
      inCall: false,
      callType: 'audio',
      muted: false,
      videoOff: false,
      lowDataMode: 'ultra_low',
    };
    clients.set(peerId, client);

    ws.on('message', (raw) => {
      let parsed: {event?: string; data?: Record<string, unknown>};
      try {
        parsed = JSON.parse(raw.toString()) as {event?: string; data?: Record<string, unknown>};
      } catch {
        return;
      }

      const event = parsed.event;
      const data = parsed.data || {};

      if (event === 'room:join' || event === 'room:create') {
        const prevRoom = client.roomId;
        const wasInCall = client.inCall;

        const nextRoomId =
          event === 'room:create'
            ? sanitizeRoomId(
                (typeof data.roomId === 'string' && data.roomId) ||
                  `golpo-${Math.random().toString(36).slice(2, 7)}`
              )
            : sanitizeRoomId(data.roomId);

        const nextName = sanitizeText(data.userName, 36);
        if (nextName) client.name = nextName;
        const nextEmoji = sanitizeText(data.avatarEmoji, 8);
        if (nextEmoji) client.avatarEmoji = nextEmoji;

        if (prevRoom !== nextRoomId && wasInCall) {
          client.inCall = false;
          broadcastToRoom(prevRoom, 'call:peer_left', {peerId}, peerId);
          broadcastToRoom(prevRoom, 'call:participants', {
            callPeers: getRoomPeers(prevRoom).filter((p) => p.inCall),
          });
        }

        const room = getOrCreateRoom(
          nextRoomId,
          typeof data.roomName === 'string' ? data.roomName : undefined
        );
        client.roomId = room.id;

        sendJson(ws, 'session:ready', {
          selfPeerId: peerId,
          room: {id: room.id, name: room.name},
          roomsList: getRoomsSummary(),
          messages: room.messages,
          peers: getRoomPeers(room.id),
          callPeers: getRoomPeers(room.id).filter((p) => p.inCall),
        });

        if (prevRoom !== room.id) {
          broadcastToRoom(prevRoom, 'peers:updated', {peers: getRoomPeers(prevRoom)});
        }
        broadcastToRoom(room.id, 'peers:updated', {peers: getRoomPeers(room.id)});
        broadcastToAll('room:updated', {roomsList: getRoomsSummary()});
        return;
      }

      if (event === 'chat:send') {
        const room = getOrCreateRoom(client.roomId);
        const msgId = sanitizeText(data.id, 64) || crypto.randomUUID();
        if (room.messages.some((m) => m.id === msgId)) return;

        const kindRaw = data.kind;
        const kind: StoredMessage['kind'] =
          kindRaw === 'voice' || kindRaw === 'heart' ? kindRaw : 'text';

        let text = sanitizeText(data.text, 2000);
        let audioDataUrl: string | undefined;
        let durationSec: number | undefined;

        if (kind === 'heart') {
          text = '❤️';
        } else if (kind === 'voice') {
          const rawAudio = typeof data.audioDataUrl === 'string' ? data.audioDataUrl : '';
          if (!rawAudio.startsWith('data:audio/') || rawAudio.length > 480000) {
            return;
          }
          audioDataUrl = rawAudio;
          durationSec =
            typeof data.durationSec === 'number'
              ? Math.max(1, Math.min(120, Math.round(data.durationSec)))
              : 1;
          text = text || `ভয়েস মেসেজ (${durationSec} সে.)`;
        } else if (!text) {
          return;
        }

        const message: StoredMessage = {
          id: msgId,
          roomId: room.id,
          senderPeerId: client.peerId,
          senderName: client.name,
          senderAvatarEmoji: client.avatarEmoji,
          senderColor: client.avatarColor,
          kind,
          text,
          audioDataUrl,
          durationSec,
          reactions: {},
          createdAt: Date.now(),
        };

        room.messages.push(message);
        if (room.messages.length > MAX_MESSAGES_PER_ROOM) {
          room.messages = room.messages.slice(-MAX_MESSAGES_PER_ROOM);
        }
        persistRoomsToDisk(rooms);

        broadcastToRoom(room.id, 'chat:message', {message});
        broadcastToAll('room:updated', {roomsList: getRoomsSummary()});
        return;
      }

      if (event === 'chat:react') {
        const room = rooms.get(client.roomId);
        if (!room) return;
        const messageId = sanitizeText(data.messageId, 64);
        const emoji = sanitizeText(data.emoji, 8);
        if (!ALLOWED_REACTIONS.has(emoji)) return;

        const msg = room.messages.find((m) => m.id === messageId);
        if (!msg) return;

        const list = msg.reactions[emoji] || [];
        const label = client.name;
        const idx = list.indexOf(label);
        if (idx >= 0) {
          list.splice(idx, 1);
          if (list.length === 0) {
            delete msg.reactions[emoji];
          } else {
            msg.reactions[emoji] = list;
          }
        } else {
          msg.reactions[emoji] = [...list, label];
        }
        persistRoomsToDisk(rooms);
        broadcastToRoom(room.id, 'chat:reaction', {
          messageId: msg.id,
          reactions: msg.reactions,
        });
        return;
      }

      if (event === 'chat:typing') {
        broadcastToRoom(
          client.roomId,
          'chat:typing',
          {
            peerId: client.peerId,
            userName: client.name,
            isTyping: Boolean(data.isTyping),
          },
          client.peerId
        );
        return;
      }

      if (event === 'call:start' || event === 'call:join') {
        const room = getOrCreateRoom(client.roomId);
        const callType: CallType = data.callType === 'video' ? 'video' : 'audio';
        const wasInCall = client.inCall;

        client.inCall = true;
        client.callType = callType;
        client.muted = false;
        client.videoOff = callType === 'audio';

        const callPeers = getRoomPeers(room.id).filter((p) => p.inCall);
        broadcastToRoom(room.id, 'call:participants', {callPeers});
        broadcastToRoom(room.id, 'peers:updated', {peers: getRoomPeers(room.id)});

        if (event === 'call:start' && !wasInCall) {
          broadcastToRoom(
            room.id,
            'call:ringing',
            {
              fromPeerId: client.peerId,
              fromName: client.name,
              callType,
              roomId: room.id,
              roomName: room.name,
            },
            client.peerId
          );
        }
        return;
      }

      if (event === 'call:leave') {
        if (client.inCall) {
          client.inCall = false;
          broadcastToRoom(client.roomId, 'call:peer_left', {peerId: client.peerId}, client.peerId);
          broadcastToRoom(client.roomId, 'call:participants', {
            callPeers: getRoomPeers(client.roomId).filter((p) => p.inCall),
          });
          broadcastToRoom(client.roomId, 'peers:updated', {
            peers: getRoomPeers(client.roomId),
          });
        }
        return;
      }

      if (event === 'call:media_state') {
        client.muted = Boolean(data.muted);
        client.videoOff = Boolean(data.videoOff);
        if (
          data.lowDataMode === 'ultra_low' ||
          data.lowDataMode === 'balanced' ||
          data.lowDataMode === 'hd'
        ) {
          client.lowDataMode = data.lowDataMode;
        }
        broadcastToRoom(client.roomId, 'call:participants', {
          callPeers: getRoomPeers(client.roomId).filter((p) => p.inCall),
        });
        return;
      }

      if (event === 'webrtc:signal') {
        const targetPeerId = sanitizeText(data.targetPeerId, 64);
        const signalType = data.signalType;
        if (
          !targetPeerId ||
          (signalType !== 'offer' && signalType !== 'answer' && signalType !== 'ice')
        ) {
          return;
        }
        const target = clients.get(targetPeerId);
        if (target && target.roomId === client.roomId) {
          sendJson(target.ws, 'webrtc:signal', {
            fromPeerId: client.peerId,
            signalType,
            payload: data.payload,
          });
        }
      }
    });

    ws.on('close', () => {
      const prevRoom = client.roomId;
      const wasInCall = client.inCall;
      clients.delete(peerId);

      if (wasInCall) {
        broadcastToRoom(prevRoom, 'call:peer_left', {peerId});
        broadcastToRoom(prevRoom, 'call:participants', {
          callPeers: getRoomPeers(prevRoom).filter((p) => p.inCall),
        });
      }
      broadcastToRoom(prevRoom, 'peers:updated', {peers: getRoomPeers(prevRoom)});
      broadcastToAll('room:updated', {roomsList: getRoomsSummary()});
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Maruf-Ruksir Golpo server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
