import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FunBackground } from '../src/components/FunBackground';
import { ToyButton } from '../src/components/ToyButton';
import { useSound } from '../src/lib/sound';
import { COLORS, FONT } from '../src/theme';

const TITLE_COLORS = ['#FF4D4D', '#FF9F1C', '#FFD23F', '#2ECC71', '#3B6FF0', '#A855F7', '#FF5FA8'];

function Letter({ ch, i, size }: { ch: string; i: number; size: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(i * 110, withRepeat(withSequence(withTiming(1, { duration: 600, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 600, easing: Easing.inOut(Easing.quad) })), -1));
  }, [i, t]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: -10 * t.value }, { rotate: `${(t.value - 0.5) * 8}deg` }] }));
  return (
    <Animated.Text
      style={[
        {
          fontFamily: FONT.bold,
          fontSize: size,
          color: TITLE_COLORS[i % TITLE_COLORS.length],
          textShadowColor: 'rgba(59,46,90,0.9)',
          textShadowOffset: { width: 0, height: 5 },
          textShadowRadius: 0,
        },
        st,
      ]}
    >
      {ch}
    </Animated.Text>
  );
}

function Word({ text, size }: { text: string; size: number }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
      {text.split('').map((c, i) => (
        <Letter key={i} ch={c} i={i} size={size} />
      ))}
    </View>
  );
}

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { enabled, toggle } = useSound();
  const base = Math.min(width, height);
  const titleSize = Math.max(40, Math.min(96, base * 0.13));
  const mascot = Math.max(80, Math.min(180, base * 0.22));

  const bob = useSharedValue(0);
  useEffect(() => {
    bob.value = withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0, { duration: 900 })), -1);
  }, [bob]);
  const bobStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -14 * bob.value }, { rotate: `${(bob.value - 0.5) * 10}deg` }] }));

  return (
    <FunBackground>
      <View style={[styles.top, { top: insets.top + 12, right: insets.right + 16 }]}>
        <ToyButton color={enabled ? COLORS.green : '#9AA3B2'} round height={64} onPress={toggle} accessibilityLabel="Ses">
          <Ionicons name={enabled ? 'volume-high' : 'volume-mute'} size={32} color="#fff" />
        </ToyButton>
      </View>

      <View style={styles.center}>
        <Animated.Text style={[{ fontSize: mascot }, bobStyle]}>🎨</Animated.Text>
        <Word text="Haydi" size={titleSize} />
        <Word text="Boyayalım!" size={titleSize} />
        <View style={{ height: Math.max(24, base * 0.06) }} />
        <ToyButton color={COLORS.orange} height={Math.max(76, base * 0.12)} depth={8} radius={40} onPress={() => router.push('/gallery')} accessibilityLabel="Boyamaya Başla">
          <Ionicons name="play" size={Math.max(36, base * 0.06)} color="#fff" />
          <Text style={[styles.btnText, { fontSize: Math.max(26, base * 0.05) }]}>Boyamaya Başla</Text>
        </ToyButton>
      </View>

      <Text style={[styles.deco, { left: 24, bottom: insets.bottom + 20 }]}>🖍️</Text>
      <Text style={[styles.deco, { right: 24, bottom: insets.bottom + 20 }]}>🌈</Text>
    </FunBackground>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', zIndex: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  btnText: { fontFamily: FONT.bold, color: '#fff' },
  deco: { position: 'absolute', fontSize: 56 },
});
