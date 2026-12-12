import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { FONT } from '../../src/theme';

let CachedPaintScreen: React.ComponentType | null = null;
let skiaLoadPromise: Promise<React.ComponentType> | null = null;

function loadWebPaintScreen(): Promise<React.ComponentType> {
  if (skiaLoadPromise) return skiaLoadPromise;
  skiaLoadPromise = (async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { LoadSkiaWeb } = require('@shopify/react-native-skia/lib/module/web');
    try {
      await LoadSkiaWeb({ locateFile: (file: string) => `/${file}` });
    } catch {
      await LoadSkiaWeb({
        locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/canvaskit-wasm@0.39.1/bin/full/${file}`,
      });
    }
    const mod = await import('../../src/screens/PaintScreen');
    CachedPaintScreen = mod.default;
    return mod.default;
  })().catch((err) => {
    skiaLoadPromise = null;
    throw err;
  });
  return skiaLoadPromise;
}

function WebPaintLoader() {
  const [Comp, setComp] = useState<React.ComponentType | null>(() => CachedPaintScreen);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (Comp) return;
    let alive = true;
    loadWebPaintScreen()
      .then((Loaded) => {
        if (alive) setComp(() => Loaded);
      })
      .catch((e) => {
        if (alive) setErr(String(e?.message ?? e));
      });
    return () => {
      alive = false;
    };
  }, [Comp]);

  if (err) {
    return (
      <View style={styles.loader}>
        <Text style={styles.emoji}>🎨</Text>
        <Text style={styles.label}>Boyama motoru yüklenemedi</Text>
      </View>
    );
  }

  if (!Comp) {
    return (
      <View style={styles.loader}>
        <Text style={styles.emoji}>🎨</Text>
        <ActivityIndicator size="large" color="#FF9F1C" style={{ marginTop: 14 }} />
        <Text style={styles.label}>Tuval hazırlanıyor...</Text>
      </View>
    );
  }

  return <Comp />;
}

export default function PaintRoute() {
  if (Platform.OS === 'web') {
    return <WebPaintLoader />;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const NativePaintScreen = require('../../src/screens/PaintScreen').default;
  return <NativePaintScreen />;
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF1D0',
  },
  emoji: { fontSize: 60 },
  label: {
    fontFamily: FONT.bold,
    fontSize: 22,
    color: '#3B2E5A',
    marginTop: 12,
  },
});
