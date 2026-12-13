import { Ionicons } from '@expo/vector-icons';
import React, { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { soft } from '../lib/feedback';
import { PATTERNS, PatternDef } from '../lib/patterns';
import { STICKERS, StickerDef } from '../lib/stickers';
import {
  GRADIENTS,
  GradientDef,
  PALETTE,
  PaletteColor,
  shade,
} from '../theme';

function SwatchFrame({
  size,
  selected,
  premium,
  bg,
  borderColor,
  label,
  badgeCheck,
  showGloss = true,
  onPress,
  children,
}: {
  size: number;
  selected: boolean;
  premium?: boolean;
  bg: string;
  borderColor: string;
  label: string;
  badgeCheck?: boolean;
  showGloss?: boolean;
  onPress: () => void;
  children?: React.ReactNode;
}) {
  const st = useAnimatedStyle(() => ({
    transform: [
      { translateX: withSpring(selected ? -8 : 0, { damping: 6, stiffness: 220 }) },
      { scale: withSpring(selected ? 1.18 : 1, { damping: 6, stiffness: 220 }) },
    ],
  }));
  const arrow = useAnimatedStyle(() => ({
    opacity: withSpring(selected ? 1 : 0),
    transform: [{ translateX: withSpring(selected ? 0 : 8) }],
  }));
  const innerRadius = Math.max(4, size / 3 - 3.5);

  return (
    <View style={styles.row}>
      <Animated.View style={[styles.arrow, arrow]}>
        <Ionicons name="caret-forward" size={22} color="#3B2E5A" />
      </Animated.View>
      <Pressable onPress={onPress} hitSlop={3} accessibilityRole="button" accessibilityLabel={label}>
        <Animated.View
          style={[
            styles.swatch,
            {
              width: size,
              height: size,
              borderRadius: size / 3,
              backgroundColor: bg,
              borderColor,
            },
            selected && styles.selected,
            st,
          ]}
        >
          {children ? (
            <View style={[styles.innerClip, { borderRadius: innerRadius }]}>
              {children}
              {showGloss && <View style={styles.gloss} />}
            </View>
          ) : (
            showGloss && <View style={styles.gloss} />
          )}

          {selected && !premium &&
            (badgeCheck ? (
              <View style={styles.checkBadge}>
                <Ionicons name="checkmark" size={15} color="#fff" />
              </View>
            ) : (
              <Ionicons name="checkmark" size={size * 0.5} color="rgba(255,255,255,0.95)" />
            ))}

          {premium && (
            <View style={styles.lock}>
              <Ionicons name="lock-closed" size={size * 0.3} color="#fff" />
            </View>
          )}
        </Animated.View>
      </Pressable>
    </View>
  );
}

const PatternTileSvg = memo(function PatternTileSvg({ p }: { p: PatternDef }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100">
      <Rect x="0" y="0" width="100" height="100" fill={p.bg} />
      {p.shapes.map((s, idx) => (
        <Path key={idx} d={s.d} fill={s.fill} fillOpacity={s.opacity ?? 1} />
      ))}
    </Svg>
  );
});

const GradientTileSvg = memo(function GradientTileSvg({ g }: { g: GradientDef }) {
  const gid = `swatch-grad-${g.id}`;
  const last = Math.max(1, g.colors.length - 1);
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100">
      <Defs>
        <SvgLinearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
          {g.colors.map((c, idx) => (
            <Stop key={idx} offset={`${Math.round((idx / last) * 100)}%`} stopColor={c} />
          ))}
        </SvgLinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill={`url(#${gid})`} />
    </Svg>
  );
});

const StickerTileSvg = memo(function StickerTileSvg({ s }: { s: StickerDef }) {
  const outer = s.shapes.filter((sh) => !sh.detail);
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100">
      <Rect x="0" y="0" width="100" height="100" fill={s.swatchBg} />
      {/* Beyaz kesimli çıkartma kenarı */}
      {outer.map((sh, idx) => (
        <Path
          key={`o${idx}`}
          d={sh.d}
          fill={sh.fill ? '#FFFFFF' : 'none'}
          stroke="#FFFFFF"
          strokeWidth={(sh.strokeWidth ?? 0) + 8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {s.shapes.map((sh, idx) => (
        <Path
          key={idx}
          d={sh.d}
          fill={sh.fill ?? 'none'}
          fillOpacity={sh.opacity ?? 1}
          stroke={sh.stroke}
          strokeWidth={sh.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
});

/** Dikey kaydırılabilir düz renk şeridi (Boya Kovası & Keçeli Kalem için). */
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
    <View style={[styles.wrap, { height, width: size + 66 }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {PALETTE.map((c) => (
          <SwatchFrame
            key={c.id}
            size={size}
            selected={selected === c.id}
            premium={c.premium}
            bg={c.hex}
            borderColor={shade(c.hex, 0.35)}
            label={c.id}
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

/** Dikey kaydırılabilir canlı gradyan şeridi (Gradyan Fırça için). */
export function GradientStrip({
  selected,
  onSelect,
  size,
  height,
}: {
  selected: string;
  onSelect: (g: GradientDef) => void;
  size: number;
  height: number;
}) {
  return (
    <View style={[styles.wrap, styles.gradientWrap, { height, width: size + 66 }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {GRADIENTS.map((g) => (
          <SwatchFrame
            key={g.id}
            size={size}
            selected={selected === g.id}
            premium={g.premium}
            bg={g.colors[0]}
            borderColor={shade(g.colors[g.colors.length - 1], 0.28)}
            label={g.label}
            badgeCheck
            onPress={() => {
              soft();
              onSelect(g);
            }}
          >
            <GradientTileSvg g={g} />
          </SwatchFrame>
        ))}
      </ScrollView>
    </View>
  );
}

/** Dikey kaydırılabilir desen şeridi (Desen Fırçası için). */
export function PatternStrip({
  selected,
  onSelect,
  size,
  height,
}: {
  selected: string;
  onSelect: (p: PatternDef) => void;
  size: number;
  height: number;
}) {
  return (
    <View style={[styles.wrap, styles.patternWrap, { height, width: size + 66 }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {PATTERNS.map((p) => (
          <SwatchFrame
            key={p.id}
            size={size}
            selected={selected === p.id}
            premium={p.premium}
            bg={p.bg}
            borderColor={p.border}
            label={p.label}
            badgeCheck
            onPress={() => {
              soft();
              onSelect(p);
            }}
          >
            <PatternTileSvg p={p} />
          </SwatchFrame>
        ))}
      </ScrollView>
    </View>
  );
}

/** Dikey kaydırılabilir çıkartma seçim şeridi (Çıkartma / Damga Makinesi için). */
export function StickerStrip({
  selected,
  onSelect,
  size,
  height,
}: {
  selected: string;
  onSelect: (s: StickerDef) => void;
  size: number;
  height: number;
}) {
  return (
    <View style={[styles.wrap, styles.stickerWrap, { height, width: size + 66 }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {STICKERS.map((s) => (
          <SwatchFrame
            key={s.id}
            size={size}
            selected={selected === s.id}
            premium={s.premium}
            bg={s.swatchBg}
            borderColor={s.border}
            label={s.label}
            badgeCheck
            showGloss={false}
            onPress={() => {
              soft();
              onSelect(s);
            }}
          >
            <StickerTileSvg s={s} />
          </SwatchFrame>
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
  gradientWrap: {
    backgroundColor: 'rgba(255,250,242,0.82)',
    borderColor: '#F3B8D8',
  },
  patternWrap: {
    backgroundColor: 'rgba(255,248,235,0.82)',
    borderColor: '#D6C2F0',
  },
  stickerWrap: {
    backgroundColor: 'rgba(255,252,240,0.86)',
    borderColor: '#9ED8F8',
  },
  content: { paddingTop: 16, paddingBottom: 26, paddingRight: 12, paddingLeft: 4, gap: 14, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  arrow: { width: 24, alignItems: 'center' },
  swatch: { alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderBottomWidth: 7 },
  innerClip: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  selected: {
    borderColor: '#3B2E5A',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  gloss: {
    position: 'absolute',
    top: 5,
    left: 8,
    width: '38%',
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  checkBadge: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#2ECC71',
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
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
