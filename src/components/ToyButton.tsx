import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { shade } from '../theme';
import { tap } from '../lib/feedback';
import { useSound } from '../lib/sound';

interface Props {
  color: string;
  onPress?: () => void;
  children: React.ReactNode;
  width?: number;
  height?: number;
  round?: boolean;
  disabled?: boolean;
  depth?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/** Duolingo / Toca Boca tarzı 3D oyuncak buton: alt kenarı kalın ve koyu, basınca çöker. */
export function ToyButton({
  color,
  onPress,
  children,
  width,
  height = 64,
  round,
  disabled,
  depth = 6,
  radius,
  style,
  accessibilityLabel,
}: Props) {
  const p = useSharedValue(0);
  const { play } = useSound();
  const w = round ? height : width;
  const r = radius ?? (round ? height / 2 : 22);

  const anim = useAnimatedStyle(() => ({
    transform: [{ translateY: p.value * (depth - 2) }],
    borderBottomWidth: depth - p.value * (depth - 2),
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPressIn={() => {
        p.value = withSpring(1, { damping: 18, stiffness: 400 });
      }}
      onPressOut={() => {
        p.value = withSpring(0, { damping: 10, stiffness: 300 });
      }}
      onPress={() => {
        tap();
        play('tap');
        onPress?.();
      }}
      hitSlop={8}
      style={[{ height: height + depth, width: w, opacity: disabled ? 0.45 : 1 }, style]}
    >
      <Animated.View
        style={[
          styles.face,
          {
            height: height,
            backgroundColor: color,
            borderColor: shade(color, 0.28),
            borderRadius: r,
            paddingHorizontal: round ? 0 : 22,
          },
          anim,
        ]}
      >
        <View style={styles.shine} pointerEvents="none" />
        {children}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  face: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    borderBottomWidth: 6,
    overflow: 'hidden',
  },
  shine: {
    position: 'absolute',
    top: 5,
    left: 14,
    right: 14,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
});
