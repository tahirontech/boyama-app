import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Skia web'de CanvasKit (WASM) yüklenmeden içe aktarılamaz.
 * Bu modül '@shopify/react-native-skia' ana girişini İÇE AKTARMAZ; yalnızca web yükleyicisini kullanır.
 */
let ready = Platform.OS !== 'web';
let promise: Promise<void> | null = null;

export function loadSkiaWeb(): Promise<void> {
  if (ready) return Promise.resolve();
  if (promise) return promise;
  promise = (async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { LoadSkiaWeb } = require('@shopify/react-native-skia/lib/module/web');
    try {
      await LoadSkiaWeb({ locateFile: (file: string) => `/${file}` });
    } catch {
      await LoadSkiaWeb({
        locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/canvaskit-wasm@0.39.1/bin/full/${file}`,
      });
    }
    ready = true;
  })().catch((err) => {
    promise = null;
    throw err;
  });
  return promise;
}

export function useSkiaReady(): { ready: boolean; error: string | null } {
  const [isReady, setReady] = useState(ready);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (isReady) return;
    let alive = true;
    loadSkiaWeb()
      .then(() => alive && setReady(true))
      .catch((e) => alive && setError(String(e?.message ?? e)));
    return () => {
      alive = false;
    };
  }, [isReady]);
  return { ready: isReady, error };
}
