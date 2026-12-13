import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSkiaReady } from '../src/lib/skiaWeb';
import { FONT } from '../src/theme';

/** Sihirli Bulut (Kazı-Kazan) modu. Skia web'de hazır olana kadar kısa bir yükleme göstergesi çıkar. */
export default function MagicRoute() {
  const { ready, error } = useSkiaReady();

  if (!ready) {
    return (
      <View style={styles.loader}>
        <Text style={styles.emoji}>☁️✨</Text>
        {error ? (
          <Text style={styles.label}>Sihirli bulut yüklenemedi</Text>
        ) : (
          <>
            <ActivityIndicator size="large" color="#A855F7" style={{ marginTop: 14 }} />
            <Text style={styles.label}>Bulutlar toplanıyor...</Text>
          </>
        )}
      </View>
    );
  }

  // Skia modülü yalnızca CanvasKit hazır olduktan sonra değerlendirilir.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const MagicScreen = require('../src/screens/MagicScreen').default as React.ComponentType;
  return <MagicScreen />;
}

const styles = StyleSheet.create({
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E9DDFF' },
  emoji: { fontSize: 60 },
  label: { fontFamily: FONT.bold, fontSize: 22, color: '#3B2E5A', marginTop: 12 },
});
