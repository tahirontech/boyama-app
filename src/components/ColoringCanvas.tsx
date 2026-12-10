import React, { forwardRef, memo, useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';
import ViewShot from 'react-native-view-shot';
import type { Drawing, Matrix } from '../assets/drawings/types';
import { matrixStr } from './DrawingPreview';

interface Props {
  drawing: Drawing;
  fills: Record<string, string>;
  onRegionPress: (regionId: string) => void;
}

const Region = memo(function Region({
  id,
  d,
  transform,
  fillRule,
  fill,
  onPress,
}: {
  id: string;
  d: string;
  transform?: Matrix;
  fillRule?: 'evenodd';
  fill: string;
  onPress: (id: string) => void;
}) {
  return <Path d={d} transform={matrixStr(transform)} fill={fill} fillRule={fillRule} onPress={() => onPress(id)} />;
});

function Spark({ i, x, y, k }: { i: number; x: number; y: number; k: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = 0;
    t.value = withTiming(1, { duration: 650 });
  }, [k, t]);
  const ang = (i / 7) * Math.PI * 2;
  const st = useAnimatedStyle(() => ({
    opacity: 1 - t.value,
    transform: [
      { translateX: Math.cos(ang) * 46 * t.value },
      { translateY: Math.sin(ang) * 46 * t.value },
      { scale: 0.6 + 0.7 * (1 - Math.abs(t.value - 0.4)) },
    ],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x - 10, top: y - 12 }, st]} pointerEvents="none">
      <Text style={{ fontSize: 20 }}>{i % 2 ? '⭐' : '✨'}</Text>
    </Animated.View>
  );
}

/** Tıkla-boya tuvali: kapalı alana dokun -> o alan boyanır. Siyah çizgiler/gözler kilitlidir. */
export const ColoringCanvas = forwardRef<ViewShot, Props>(function ColoringCanvas({ drawing, fills, onRegionPress }, ref) {
  const box = useRef<View>(null);
  const last = useRef({ x: 0, y: 0 });
  const [burst, setBurst] = useState<{ x: number; y: number; k: number } | null>(null);
  const pop = useSharedValue(1);

  const press = useCallback(
    (id: string) => {
      onRegionPress(id);
      pop.value = withSequence(withTiming(1.015, { duration: 70 }), withSpring(1, { damping: 8, stiffness: 300 }));
      box.current?.measureInWindow((ox, oy) => {
        setBurst((b) => ({ x: last.current.x - ox, y: last.current.y - oy, k: (b?.k ?? 0) + 1 }));
      });
    },
    [onRegionPress, pop]
  );

  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <Animated.View
      style={[styles.paper, popStyle]}
    >
      <View
        ref={box}
        collapsable={false}
        style={styles.fill}
        onStartShouldSetResponderCapture={(e) => {
          last.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
          return false;
        }}
      >
        <ViewShot ref={ref} options={{ format: 'png', quality: 1 }} style={styles.shot}>
          <View style={styles.sheet}>
            <Svg width="100%" height="100%" viewBox={drawing.viewBox} preserveAspectRatio="xMidYMid meet">
              {drawing.layers.map((l, i) =>
                l.kind === 'region' ? (
                  <Region
                    key={l.id}
                    id={l.id}
                    d={l.d}
                    transform={l.transform}
                    fillRule={l.fillRule}
                    fill={fills[l.id] ?? l.fill}
                    onPress={press}
                  />
                ) : (
                  <Path key={`s${i}`} d={l.d} transform={matrixStr(l.transform)} fill={l.fill} fillRule={l.fillRule} />
                )
              )}
              <G pointerEvents="none">
                {drawing.lines.map((ln, i) => (
                  <Path
                    key={i}
                    d={ln.d}
                    transform={matrixStr(ln.transform)}
                    fill="none"
                    stroke={ln.stroke}
                    strokeWidth={ln.strokeWidth}
                    strokeLinejoin={ln.linejoin}
                    strokeLinecap={ln.linecap}
                  />
                ))}
              </G>
            </Svg>
          </View>
        </ViewShot>
        {burst && (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {Array.from({ length: 7 }, (_, i) => (
              <Spark key={i} i={i} x={burst.x} y={burst.y} k={burst.k} />
            ))}
          </View>
        )}
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  paper: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 10,
    borderBottomWidth: 8,
    borderColor: '#E3D9C6',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  fill: { flex: 1 },
  shot: { flex: 1, backgroundColor: '#FFFFFF' },
  sheet: { flex: 1, backgroundColor: '#FFFFFF', padding: 8 },
});
