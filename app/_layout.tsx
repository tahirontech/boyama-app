import 'react-native-gesture-handler';
import { Fredoka_400Regular, Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold, useFonts } from '@expo-google-fonts/fredoka';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SoundProvider } from '../src/lib/sound';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { width, height } = useWindowDimensions();
  const [loaded, error] = useFonts({ Fredoka_400Regular, Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SoundProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: '#7FD6FF' } }} />
          {width < height && (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#7FD6FF', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 72 }}>???</Text>
              <Text style={{ fontFamily: 'Fredoka_700Bold', fontSize: 28, color: '#3B2E5A', marginTop: 12 }}>Cihazý yan çevir</Text>
            </View>
          )}
        </SoundProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
