import { Audio } from 'expo-av';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export type SoundName = 'tap' | 'fill' | 'undo' | 'save';

/**
 * Ses altyapısı. Ses dosyası eklemek için `src/assets/sounds/` altına mp3 koyup
 * aşağıya ekleyin, örn:  fill: require('../assets/sounds/fill.mp3')
 * Dosya tanımlı değilse çağrılar sessizce atlanır.
 */
const SOUND_FILES: Partial<Record<SoundName, number>> = {};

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
      if (file == null) return;
      (async () => {
        try {
          let s = cache.current[name];
          if (!s) {
            const r = await Audio.Sound.createAsync(file);
            s = r.sound;
            cache.current[name] = s;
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
