import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSkiaReady } from '../../src/lib/skiaWeb';
import { FONT } from '../../src/theme';

/**
 * Skia, web'de CanvasKit (WASM) yüklenmeden içe aktarılamaz.
 * `useSkiaReady()` ortak yükleyicisi sayesinde Sihirli Bulut'tan geçişte tekrar bekleme olmaz.
 */
export default function PaintRoute() {
  const { ready, error } = useSkiaReady();

  if (!ready) {
    return (
      <View style={styles.loader}>
        <Text style={styles.emoji}>🎨</Text>
        {error ? (
          <Text style={styles.label}>Boyama motoru yüklenemedi</Text>
        ) : (
          <>
            <ActivityIndicator size="large" color="#FF9F1C" style={{ marginTop: 14 }} />
            <Text style={styles.label}>Tuval hazırlanıyor...</Text>
          </>
        )}
      </View>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const PaintScreen = require('../../src/screens/PaintScreen').default as React.ComponentType;
  return <PaintScreen />;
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
