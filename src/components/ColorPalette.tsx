import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { PALETTE, PaletteColor, shade } from '../theme';
import { soft } from '../lib/feedback';

function Swatch({ c, size, selected, onPress }: { c: PaletteColor; size: number; selected: boolean; onPress: () => void }) {
  const st = useAnimatedStyle(() => ({
    transform: [
      { translateY: withSpring(selected ? -10 : 0, { damping: 6, stiffness: 220 }) },
      { scale: withSpring(selected ? 1.22 : 1, { damping: 6, stiffness: 220 }) },
    ],
  }));
  return (
    <Pressable onPress={onPress} hitSlop={4} accessibilityRole="button" accessibilityLabel={c.id} style={{ width: size, height: size + 8 }}>
      <Animated.View
        style={[
          styles.swatch,
          {
            width: size,
            height: size,
            borderRadius: size / 2.6,
            backgroundColor: c.hex,
            borderColor: c.eraser ? '#C9CED8' : shade(c.hex, 0.3),
            zIndex: selected ? 5 : 0,
          },
          selected && styles.selected,
          st,
        ]}
      >
        <View style={styles.gloss} />
        {c.eraser && <Ionicons name="backspace" size={size * 0.5} color="#FF5A5F" />}
        {selected && !c.eraser && <Ionicons name="checkmark" size={size * 0.5} color="rgba(255,255,255,0.95)" />}
      </Animated.View>
    </Pressable>
  );
}

export function ColorPalette({
  selected,
  onSelect,
  size,
  columns,
}: {
  selected: string;
  onSelect: (c: PaletteColor) => void;
  size: number;
  columns: number;
}) {
  const gap = 8;
  return (
    <View style={[styles.wrap, { width: columns * (size + gap) + 20 }]}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
    gap: 8,
    padding: 10,
    paddingTop: 16,
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderRadius: 28,
  },
  swatch: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderBottomWidth: 6 },
  selected: {
    borderColor: '#3B2E5A',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  gloss: {
    position: 'absolute',
    top: 5,
    left: 8,
    width: '38%',
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
});
