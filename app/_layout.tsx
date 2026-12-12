import 'react-native-gesture-handler';
import {
  Fredoka_400Regular,
  Fredoka_500Medium,
  Fredoka_600SemiBold,
  Fredoka_700Bold,
  useFonts,
} from '@expo-google-fonts/fredoka';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SoundProvider } from '../src/lib/sound';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Fredoka_400Regular,
    Fredoka_500Medium,
    Fredoka_600SemiBold,
    Fredoka_700Bold,
  });
  const { width, height } = useWindowDimensions();

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <SoundProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'fade',
              contentStyle: { backgroundColor: '#7FD6FF' },
            }}
          />
          {width < height && (
            <View style={styles.rotateOverlay}>
              <Text style={styles.rotateEmoji}>📱↻</Text>
              <Text style={styles.rotateText}>Cihazı yan çevir</Text>
            </View>
          )}
        </SoundProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  rotateOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#7FD6FF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  rotateEmoji: { fontSize: 72 },
  rotateText: {
    fontFamily: 'Fredoka_700Bold',
    fontSize: 28,
    color: '#3B2E5A',
    marginTop: 12,
    textAlign: 'center',
  },
});
