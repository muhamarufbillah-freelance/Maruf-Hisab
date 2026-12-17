import {CallQualityMode, CallType} from '../types/chat';

export interface QualityProfile {
  id: CallQualityMode;
  label: string;
  shortLabel: string;
  audioBitrate: number; // bps
  videoBitrate: number; // bps
  videoWidth: number;
  videoHeight: number;
  frameRate: number;
  badgeText: string;
}

export const QUALITY_PROFILES: Record<CallQualityMode, QualityProfile> = {
  ultra_low: {
    id: 'ultra_low',
    label: 'আল্ট্রা লো-ডাটা (কম এমবি)',
    shortLabel: 'লো-ডাটা',
    audioBitrate: 18000,
    videoBitrate: 90000,
    videoWidth: 192,
    videoHeight: 144,
    frameRate: 10,
    badgeText: '~১৮ kbps · ডাটা সেভার',
  },
  balanced: {
    id: 'balanced',
    label: 'ব্যালেন্সড (সাধারণ ডাটা)',
    shortLabel: 'সাধারণ',
    audioBitrate: 36000,
    videoBitrate: 220000,
    videoWidth: 320,
    videoHeight: 240,
    frameRate: 15,
    badgeText: '~৩৬ kbps · স্মুথ',
  },
  hd: {
    id: 'hd',
    label: 'হাই কোয়ালিটি (HD)',
    shortLabel: 'HD',
    audioBitrate: 64000,
    videoBitrate: 850000,
    videoWidth: 640,
    videoHeight: 480,
    frameRate: 24,
    badgeText: 'HD কোয়ালিটি',
  },
};

export const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    {urls: 'stun:stun.l.google.com:19302'},
    {urls: 'stun:stun1.l.google.com:19302'},
    {urls: 'stun:stun2.l.google.com:19302'},
  ],
};

export function getMediaConstraints(
  callType: CallType,
  mode: CallQualityMode
): MediaStreamConstraints {
  const profile = QUALITY_PROFILES[mode];
  return {
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1,
      sampleRate: mode === 'ultra_low' ? 16000 : 48000,
    },
    video:
      callType === 'video'
        ? {
            width: {ideal: profile.videoWidth, max: profile.videoWidth},
            height: {ideal: profile.videoHeight, max: profile.videoHeight},
            frameRate: {ideal: profile.frameRate, max: profile.frameRate},
            facingMode: 'user',
          }
        : false,
  };
}

/**
 * Optimizes SDP for Opus low-bitrate crystal-clear speech (FEC + DTX)
 * and caps video/audio media bandwidth lines for low mobile data usage.
 */
export function tuneSDPForQuality(sdp: string, mode: CallQualityMode): string {
  const profile = QUALITY_PROFILES[mode];
  const audioKbps = Math.round(profile.audioBitrate / 1000);
  const videoKbps = Math.round(profile.videoBitrate / 1000);

  const lines = sdp.split('\r\n');
  const out: string[] = [];
  let inAudio = false;
  let inVideo = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    if (line.startsWith('m=audio')) {
      inAudio = true;
      inVideo = false;
      out.push(line);
      continue;
    }
    if (line.startsWith('m=video')) {
      inAudio = false;
      inVideo = true;
      out.push(line);
      continue;
    }
    if (line.startsWith('m=')) {
      inAudio = false;
      inVideo = false;
    }

    // Replace existing b=AS lines cleanly
    if (line.startsWith('b=AS:')) {
      continue;
    }

    // Tune Opus fmtp parameters for clean voice over low-bandwidth networks
    if (inAudio && line.startsWith('a=fmtp:') && !line.includes('maxaveragebitrate')) {
      line = `${line};maxaveragebitrate=${profile.audioBitrate};useinbandfec=1;usedtx=1;stereo=0`;
    }

    out.push(line);

    // Insert bandwidth limit right after connection line c=IN
    if (line.startsWith('c=IN')) {
      if (inAudio) {
        out.push(`b=AS:${audioKbps}`);
      } else if (inVideo) {
        out.push(`b=AS:${videoKbps}`);
      }
    }
  }

  return out.join('\r\n');
}

export async function applyBitrateToPeerConnection(
  pc: RTCPeerConnection,
  mode: CallQualityMode
): Promise<void> {
  const profile = QUALITY_PROFILES[mode];
  const senders = pc.getSenders();
  for (const sender of senders) {
    if (!sender.track) continue;
    try {
      const params = sender.getParameters();
      if (!params.encodings || params.encodings.length === 0) {
        params.encodings = [{}];
      }
      params.encodings[0].maxBitrate =
        sender.track.kind === 'audio' ? profile.audioBitrate : profile.videoBitrate;
      await sender.setParameters(params);
    } catch {
      // Some browsers restrict setParameters before negotiation completes
    }
  }
}
