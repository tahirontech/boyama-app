import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

const GLYPHS = ['⭐', '🌟', '✨', '🎉', '💖', '🎈'];
const COLORS = ['#FF4D4D', '#FFD93D', '#2ECC71', '#38BDF8', '#A855F7', '#FF5FA8', '#FF9F1C'];

function Piece({ i, w, h, seed }: { i: number; w: number; h: number; seed: number }) {
  const cfg = useMemo(() => {
    const r = (n: number) => {
      const x = Math.sin(seed * 999 + i * 97.13 + n * 13.7) * 10000;
      return x - Math.floor(x);
    };
    return {
      x: r(1) * w,
      delay: r(2) * 500,
      dur: 1800 + r(3) * 1400,
      drift: (r(4) - 0.5) * 160,
      spin: (r(5) - 0.5) * 900,
      size: 18 + r(6) * 22,
      glyph: r(7) > 0.45 ? GLYPHS[Math.floor(r(8) * GLYPHS.length)] : null,
      color: COLORS[Math.floor(r(9) * COLORS.length)],
    };
  }, [i, w, seed]);

  const t = useSharedValue(0);
  useEffect(() => {
    t.value = 0;
    t.value = withDelay(cfg.delay, withTiming(1, { duration: cfg.dur, easing: Easing.in(Easing.quad) }));
  }, [seed, cfg, t]);

  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.85 ? 1 : (1 - t.value) / 0.15,
    transform: [
      { translateY: -40 + t.value * (h + 80) },
      { translateX: cfg.drift * t.value },
      { rotate: `${cfg.spin * t.value}deg` },
    ],
  }));

  return (
    <Animated.View style={[styles.piece, { left: cfg.x }, style]}>
      {cfg.glyph ? (
        <Text style={{ fontSize: cfg.size }}>{cfg.glyph}</Text>
      ) : (
        <View style={{ width: cfg.size * 0.5, height: cfg.size * 0.8, backgroundColor: cfg.color, borderRadius: 3 }} />
      )}
    </Animated.View>
  );
}

/** Yıldız/konfeti yağmuru. `seed` değiştikçe yeniden oynar; seed 0 = gizli. */
export function Confetti({ seed, count = 46 }: { seed: number; count?: number }) {
  const { width, height } = useWindowDimensions();
  if (!seed) return null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.container]} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <Piece key={`${seed}-${i}`} i={i} w={width} h={height} seed={seed} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { zIndex: 5, elevation: 5 },
  piece: { position: 'absolute', top: 0 },
});
