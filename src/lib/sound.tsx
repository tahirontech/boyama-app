import { Audio } from 'expo-av';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';

export type SoundName = 'tap' | 'fill' | 'undo' | 'save' | 'celebrate' | 'sparkle';

/** Harici MP3 eklemek isterseniz buraya tanımlayabilirsiniz; tanımlı değilse sentezlenmiş ses çalar. */
const SOUND_FILES: Partial<Record<SoundName, number>> = {};

// ---------- Web Audio API Sentezleyici (Web) ----------
let webAudioCtx: AudioContext | null = null;

function getWebAudio(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!webAudioCtx) webAudioCtx = new Ctor();
  if (webAudioCtx.state === 'suspended') {
    webAudioCtx.resume().catch(() => {});
  }
  return webAudioCtx;
}

function playBellNote(ctx: AudioContext, freq: number, startOffset: number, duration: number, peak = 0.14) {
  const t0 = ctx.currentTime + startOffset;
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();

  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, t0);

  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 2, t0);

  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.22, t0);

  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(peak, t0 + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);

  osc1.connect(gain);
  osc2.connect(g2);
  g2.connect(gain);
  gain.connect(ctx.destination);

  osc1.start(t0);
  osc2.start(t0);
  osc1.stop(t0 + duration + 0.02);
  osc2.stop(t0 + duration + 0.02);
}

function playWebSynth(name: SoundName) {
  const ctx = getWebAudio();
  if (!ctx) return;

  if (name === 'celebrate' || name === 'save') {
    // Tatlı müzik kutusu / glockenspiel başarı melodisi: C5 -> E5 -> G5 -> C6 (+ E6/G5 akor ışıltısı)
    const notes: [number, number, number, number][] = [
      [523.25, 0.0, 0.36, 0.13],
      [659.25, 0.11, 0.38, 0.13],
      [783.99, 0.22, 0.42, 0.14],
      [1046.5, 0.34, 0.72, 0.16],
      [783.99, 0.35, 0.62, 0.08],
      [1318.51, 0.46, 0.58, 0.09],
    ];
    for (const [f, st, dur, pk] of notes) {
      playBellNote(ctx, f, st, dur, pk);
    }
  } else if (name === 'fill') {
    playBellNote(ctx, 587.33, 0, 0.11, 0.055);
  } else if (name === 'undo') {
    playBellNote(ctx, 392.0, 0, 0.12, 0.05);
  } else if (name === 'sparkle') {
    const notes = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    playBellNote(ctx, freq, 0, 0.09, 0.032);
  }
}

// ---------- Mobil (expo-av) için Bellek İçi WAV Başarı Çanı ----------
let cachedCelebrationWavUri: string | null = null;

function encodeBase64(bytes: Uint8Array): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const n = (b0 << 16) | (b1 << 8) | b2;
    out += chars[(n >> 18) & 63];
    out += chars[(n >> 12) & 63];
    out += i + 1 < bytes.length ? chars[(n >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? chars[n & 63] : '=';
  }
  return out;
}

function getCelebrationWavDataUri(): string {
  if (cachedCelebrationWavUri) return cachedCelebrationWavUri;
  const sr = 22050;
  const durSec = 1.1;
  const numSamples = Math.floor(sr * durSec);
  const dataSize = numSamples * 2;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const notes: [number, number, number, number][] = [
    [523.25, 0.0, 0.36, 0.24],
    [659.25, 0.11, 0.38, 0.24],
    [783.99, 0.22, 0.42, 0.25],
    [1046.5, 0.34, 0.72, 0.28],
    [1318.51, 0.46, 0.56, 0.16],
  ];

  for (let i = 0; i < numSamples; i++) {
    const t = i / sr;
    let sample = 0;
    for (const [freq, st, d, amp] of notes) {
      const dt = t - st;
      if (dt < 0 || dt > d) continue;
      const attack = Math.min(1, dt / 0.012);
      const decay = Math.exp(-dt * 5.2);
      const env = attack * decay * amp;
      sample += env * (Math.sin(2 * Math.PI * freq * dt) + 0.25 * Math.sin(4 * Math.PI * freq * dt));
    }
    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  cachedCelebrationWavUri = `data:audio/wav;base64,${encodeBase64(new Uint8Array(buf))}`;
  return cachedCelebrationWavUri;
}

interface SoundCtx {
  enabled: boolean;
  toggle: () => void;
  play: (name: SoundName) => void;
}

const Ctx = createContext<SoundCtx>({ enabled: true, toggle: () => {}, play: () => {} });

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const [enabled, setEnabled] = useState(true);
  const cache = useRef<Partial<Record<SoundName, Audio.Sound>>>({});

  useEffect(() => {
    Audio.setAudioModeAsync({ playsInSilentModeIOS: false }).catch(() => {});
    const c = cache.current;
    return () => {
      Object.values(c).forEach((s) => s?.unloadAsync().catch(() => {}));
    };
  }, []);

  const play = useCallback(
    (name: SoundName) => {
      if (!enabled) return;
      const file = SOUND_FILES[name];

      if (Platform.OS === 'web' && file == null) {
        try {
          playWebSynth(name);
        } catch {
          /* ses hatası uygulamayı etkilemesin */
        }
        return;
      }

      const source =
        file != null
          ? file
          : name === 'celebrate' || name === 'save'
            ? { uri: getCelebrationWavDataUri() }
            : null;
      if (!source) return;

      (async () => {
        try {
          const key: SoundName = name === 'save' && file == null ? 'celebrate' : name;
          let s = cache.current[key];
          if (!s) {
            const r = await Audio.Sound.createAsync(source);
            s = r.sound;
            cache.current[key] = s;
          }
          await s.replayAsync();
        } catch {
          /* ses hatası uygulamayı etkilemesin */
        }
      })();
    },
    [enabled]
  );

  const value = useMemo(() => ({ enabled, toggle: () => setEnabled((e) => !e), play }), [enabled, play]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSound = () => useContext(Ctx);
