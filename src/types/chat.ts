export type CallQualityMode = 'ultra_low' | 'balanced' | 'hd';

export type CallType = 'audio' | 'video';

export type AllowedReaction = '❤️' | '👍' | '😂' | '😮' | '😢' | '🙏';

export const ALLOWED_REACTIONS: AllowedReaction[] = ['❤️', '👍', '😂', '😮', '😢', '🙏'];

export interface PeerInfo {
  peerId: string;
  name: string;
  avatarEmoji: string;
  avatarColor: string;
  inCall: boolean;
  callType: CallType;
  muted: boolean;
  videoOff: boolean;
  lowDataMode: CallQualityMode;
}

export interface ChatRoomSummary {
  id: string;
  name: string;
  onlineCount: number;
  lastMessageText?: string;
  lastMessageAt?: number;
}

export interface ChatMessage {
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
  reactions: Record<string, string[]>; // emoji -> array of peerNames/peerIds
  createdAt: number;
}

export interface RingingInvite {
  fromPeerId: string;
  fromName: string;
  callType: CallType;
  roomId: string;
  roomName: string;
}
