import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { PALETTE, PaletteColor, shade } from '../theme';
import { soft } from '../lib/feedback';

function Swatch({ c, size, selected, onPress }: { c: PaletteColor; size: number; selected: boolean; onPress: () => void }) {
  const st = useAnimatedStyle(() => ({
    transform: [
      { translateX: withSpring(selected ? -8 : 0, { damping: 6, stiffness: 220 }) },
      { scale: withSpring(selected ? 1.18 : 1, { damping: 6, stiffness: 220 }) },
    ],
  }));
  const arrow = useAnimatedStyle(() => ({ opacity: withSpring(selected ? 1 : 0), transform: [{ translateX: withSpring(selected ? 0 : 8) }] }));
  return (
    <View style={styles.row}>
      <Animated.View style={[styles.arrow, arrow]}>
        <Ionicons name="caret-forward" size={22} color="#3B2E5A" />
      </Animated.View>
      <Pressable onPress={onPress} hitSlop={3} accessibilityRole="button" accessibilityLabel={c.id}>
        <Animated.View
          style={[
            styles.swatch,
            { width: size, height: size, borderRadius: size / 3, backgroundColor: c.hex, borderColor: shade(c.hex, 0.35) },
            selected && styles.selected,
            st,
          ]}
        >
          <View style={styles.gloss} />
          {selected && !c.premium && <Ionicons name="checkmark" size={size * 0.5} color="rgba(255,255,255,0.95)" />}
          {c.premium && (
            <View style={styles.lock}>
              <Ionicons name="lock-closed" size={size * 0.3} color="#fff" />
            </View>
          )}
        </Animated.View>
      </Pressable>
    </View>
  );
}

/** Dikey kaydırılabilir renk şeridi. */
export function ColorStrip({
  selected,
  onSelect,
  size,
  height,
}: {
  selected: string;
  onSelect: (c: PaletteColor) => void;
  size: number;
  height: number;
}) {
  return (
    <View style={[styles.wrap, { height, width: size + 62 }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {PALETTE.map((c) => (
          <Swatch
            key={c.id}
            c={c}
            size={size}
            selected={selected === c.id}
            onPress={() => {
              soft();
              onSelect(c);
            }}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 28,
    borderWidth: 3,
    borderBottomWidth: 6,
    borderColor: '#E3D2A8',
    overflow: 'hidden',
  },
  content: { paddingVertical: 14, paddingRight: 8, gap: 12, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  arrow: { width: 24, alignItems: 'center' },
  swatch: { alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderBottomWidth: 7 },
  selected: {
    borderColor: '#3B2E5A',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  gloss: { position: 'absolute', top: 5, left: 8, width: '38%', height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.45)' },
  lock: {
    position: 'absolute',
    right: -6,
    top: -6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#3B2E5A',
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
