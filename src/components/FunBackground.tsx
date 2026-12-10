import React, { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

const BUBBLES = ['#FFD23F', '#FF6FB5', '#3DD68C', '#9B5DE5', '#FF9F1C', '#FFFFFF'];

function Bubble({ i, w, h }: { i: number; w: number; h: number }) {
  const cfg = useMemo(() => {
    const r = (n: number) => {
      const x = Math.sin(i * 77.7 + n * 31.3) * 10000;
      return x - Math.floor(x);
    };
    return { x: r(1) * w, y: r(2) * h, s: 40 + r(3) * 110, d: 3200 + r(4) * 3000, c: BUBBLES[i % BUBBLES.length] };
  }, [i, w, h]);
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withSequence(withTiming(1, { duration: cfg.d, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: cfg.d, easing: Easing.inOut(Easing.sin) })), -1);
  }, [cfg.d, t]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: -18 * t.value }, { scale: 1 + 0.08 * t.value }] }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: cfg.x - cfg.s / 2, top: cfg.y - cfg.s / 2, width: cfg.s, height: cfg.s, borderRadius: cfg.s / 2, backgroundColor: cfg.c, opacity: 0.22 },
        st,
      ]}
    />
  );
}

/** Neşeli arka plan: renkli yüzen baloncuklar. */
export function FunBackground({ color = '#7FD6FF', children }: { color?: string; children?: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  return (
    <View style={[styles.root, { backgroundColor: color }]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {Array.from({ length: 14 }, (_, i) => (
          <Bubble key={i} i={i} w={width} h={height} />
        ))}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
