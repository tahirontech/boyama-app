import React, { memo, useEffect } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { FONT } from '../theme';

export type UniverseId = 'animals' | 'magic' | 'food' | 'transport' | 'dinos' | 'space';

export interface UniverseDef {
  id: UniverseId;
  title: string;
  splashTop: string;
  splashBottom: string;
  splashShadow: string;
  titleColor: string;
  badge?: string;
  locked: boolean;
}

export const UNIVERSE_LIST: UniverseDef[] = [
  {
    id: 'animals',
    title: 'Hayvanlar',
    splashTop: '#4BE388',
    splashBottom: '#22C55E',
    splashShadow: '#15803D',
    titleColor: '#FFE033',
    badge: 'Ücretsiz',
    locked: false,
  },
  {
    id: 'magic',
    title: '✨ Sihirli Kazı-Kazan',
    splashTop: '#FBBF24',
    splashBottom: '#9333EA',
    splashShadow: '#581C87',
    titleColor: '#FFE66D',
    badge: '2 Ücretsiz!',
    locked: false,
  },
  {
    id: 'food',
    title: 'Yiyecekler',
    splashTop: '#FFB347',
    splashBottom: '#FF7A1A',
    splashShadow: '#C2410C',
    titleColor: '#FF85C0',
    badge: 'Ücretsiz',
    locked: false,
  },
  {
    id: 'transport',
    title: 'Ulaşım',
    splashTop: '#60D2FF',
    splashBottom: '#2563EB',
    splashShadow: '#1E40AF',
    titleColor: '#70D6FF',
    locked: true,
  },
  {
    id: 'dinos',
    title: 'Dinozorlar',
    splashTop: '#BEF264',
    splashBottom: '#65A30D',
    splashShadow: '#3F6212',
    titleColor: '#D9F99D',
    locked: true,
  },
  {
    id: 'space',
    title: 'Uzay & Canavarlar',
    splashTop: '#C084FC',
    splashBottom: '#DB2777',
    splashShadow: '#831843',
    titleColor: '#F5D0FE',
    locked: true,
  },
];

const OUT = '#3B2E5A';

/** Organik boya sıçraması / yüzen ada gövdesi */
const SPLASH_D =
  'M 46 150 C 18 134 20 96 52 88 C 72 83 78 62 104 54 C 128 46 154 58 176 50 C 202 41 232 45 248 68 C 263 89 294 86 298 116 C 302 146 278 164 264 176 C 248 190 250 215 218 219 C 188 223 176 208 148 214 C 118 220 94 216 74 198 C 56 182 68 162 46 150 Z';

function AnimalsCharacters() {
  return (
    <G>
      {/* Sol: Turuncu Gülümseyen Kedi */}
      <G transform="translate(96, 126)">
        <Path
          d="M -38 -24 L -34 -54 L -8 -36 C -3 -38 3 -38 8 -36 L 34 -54 L 38 -24 C 46 -12 48 2 44 16 C 38 34 20 42 0 42 C -20 42 -38 34 -44 16 C -48 2 -46 -12 -38 -24 Z"
          fill="#FF9F1C"
          stroke={OUT}
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <Path d="M -29 -24 L -27 -42 L -12 -31 Z" fill="#FFC2D9" />
        <Path d="M 29 -24 L 27 -42 L 12 -31 Z" fill="#FFC2D9" />
        <Ellipse cx="0" cy="18" rx="22" ry="15" fill="#FFF3D6" />
        <Circle cx="-15" cy="-4" r="7" fill="#1F1638" />
        <Circle cx="15" cy="-4" r="7" fill="#1F1638" />
        <Circle cx="-17" cy="-6" r="2.6" fill="#FFFFFF" />
        <Circle cx="13" cy="-6" r="2.6" fill="#FFFFFF" />
        <Ellipse cx="-24" cy="10" rx="6.5" ry="4" fill="#FF758F" opacity={0.65} />
        <Ellipse cx="24" cy="10" rx="6.5" ry="4" fill="#FF758F" opacity={0.65} />
        <Path d="M -5 8 H 5 L 0 14 Z" fill="#FF5FA8" stroke={OUT} strokeWidth={2} strokeLinejoin="round" />
        <Path d="M -9 17 Q -4 23 0 17 Q 4 23 9 17" fill="none" stroke={OUT} strokeWidth={3} strokeLinecap="round" />
      </G>

      {/* Sağ: Neşeli Penguen */}
      <G transform="translate(216, 128)">
        <Ellipse cx="-35" cy="10" rx="14" ry="22" rotation={24} origin="-35, 10" fill="#2B3A67" stroke={OUT} strokeWidth={4} />
        <Ellipse cx="35" cy="10" rx="14" ry="22" rotation={-24} origin="35, 10" fill="#2B3A67" stroke={OUT} strokeWidth={4} />
        <Ellipse cx="-16" cy="40" rx="13" ry="8" fill="#FFB703" stroke={OUT} strokeWidth={3.5} />
        <Ellipse cx="16" cy="40" rx="13" ry="8" fill="#FFB703" stroke={OUT} strokeWidth={3.5} />
        <Ellipse cx="0" cy="0" rx="37" ry="44" fill="#2B3A67" stroke={OUT} strokeWidth={4} />
        <Ellipse cx="0" cy="10" rx="25" ry="30" fill="#FFFFFF" />
        <Circle cx="-12" cy="-14" r="8.5" fill="#FFFFFF" stroke={OUT} strokeWidth={3} />
        <Circle cx="12" cy="-14" r="8.5" fill="#FFFFFF" stroke={OUT} strokeWidth={3} />
        <Circle cx="-11" cy="-13" r="4.2" fill="#1F1638" />
        <Circle cx="11" cy="-13" r="4.2" fill="#1F1638" />
        <Circle cx="-12.5" cy="-14.5" r="1.6" fill="#FFFFFF" />
        <Circle cx="9.5" cy="-14.5" r="1.6" fill="#FFFFFF" />
        <Path d="M -9 -3 L 9 -3 L 0 9 Z" fill="#FF9F1C" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      </G>
    </G>
  );
}

function MagicCharacters() {
  return (
    <G>
      {/* Arkadan Göz Kırpan Gülen Yıldız */}
      <G transform="translate(206, 98)">
        <Path
          d="M 0 -42 L 12 -14 L 42 -11 L 19 9 L 26 39 L 0 23 L -26 39 L -19 9 L -42 -11 L -12 -14 Z"
          fill="#FFE033"
          stroke={OUT}
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <Circle cx="-9" cy="-3" r="4" fill={OUT} />
        <Circle cx="9" cy="-3" r="4" fill={OUT} />
        <Path d="M -6 7 Q 0 14 6 7" fill="none" stroke={OUT} strokeWidth={3} strokeLinecap="round" />
      </G>

      {/* Ön: Pamuk Pastel Sürpriz Bulutu */}
      <G transform="translate(132, 134)">
        <Path
          d="M -52 24 C -68 24 -74 2 -60 -10 C -58 -32 -32 -42 -14 -28 C -2 -48 34 -46 42 -22 C 66 -20 74 10 54 24 Z"
          fill="#FFF1F9"
          stroke={OUT}
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <Circle cx="-20" cy="0" r="4.5" fill={OUT} />
        <Circle cx="12" cy="0" r="4.5" fill={OUT} />
        <Ellipse cx="-30" cy="8" rx="6" ry="3.5" fill="#FF85B3" opacity={0.7} />
        <Ellipse cx="22" cy="8" rx="6" ry="3.5" fill="#FF85B3" opacity={0.7} />
        <Path d="M -9 9 Q -4 16 2 9" fill="none" stroke={OUT} strokeWidth={3} strokeLinecap="round" />
      </G>

      {/* Sihirli Asa */}
      <G transform="translate(226, 152) rotate(-32)">
        <Rect x="-5" y="0" width="10" height="44" rx="5" fill="#9B5DE5" stroke={OUT} strokeWidth={3.5} />
        <Path
          d="M 0 -22 L 6 -6 L 22 -4 L 10 7 L 13 22 L 0 14 L -13 22 L -10 7 L -22 -4 L -6 -6 Z"
          fill="#FFD23F"
          stroke={OUT}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
      </G>

      {/* Parıltılar */}
      <Path d="M 74 74 L 78 84 L 88 88 L 78 92 L 74 102 L 70 92 L 60 88 L 70 84 Z" fill="#FFFFFF" stroke={OUT} strokeWidth={1.5} />
      <Path d="M 248 66 L 251 74 L 259 77 L 251 80 L 248 88 L 245 80 L 237 77 L 245 74 Z" fill="#FFE033" stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}

function FoodCharacters() {
  return (
    <G>
      {/* Sol: Kremalı Tatlı Jöle & Kiraz */}
      <G transform="translate(132, 134)">
        <Ellipse cx="0" cy="36" rx="58" ry="15" fill="#FFFFFF" stroke={OUT} strokeWidth={4} />
        <Path
          d="M -42 32 C -46 8 -34 -26 -20 -30 C -8 -33 8 -33 20 -30 C 34 -26 46 8 42 32 C 20 40 -20 40 -42 32 Z"
          fill="#FF4D79"
          stroke={OUT}
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <Path
          d="M -26 -24 C -14 -32 14 -32 26 -24 C 22 -12 12 -14 6 -6 C 0 0 -8 -14 -18 -10 Z"
          fill="#FFF3D6"
          stroke={OUT}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <Circle cx="0" cy="-36" r="11" fill="#E11D48" stroke={OUT} strokeWidth={3.5} />
        <Path d="M 2 -46 Q 10 -58 18 -54" fill="none" stroke="#22C55E" strokeWidth={3.5} strokeLinecap="round" />
        <Circle cx="-13" cy="8" r="4.5" fill={OUT} />
        <Circle cx="13" cy="8" r="4.5" fill={OUT} />
        <Path d="M -6 17 Q 0 24 6 17" fill="none" stroke={OUT} strokeWidth={3} strokeLinecap="round" />
      </G>

      {/* Sağ: Şirin Çilek */}
      <G transform="translate(222, 138)">
        <Path
          d="M 0 -30 C 24 -30 34 -8 28 16 C 22 34 8 42 0 42 C -8 42 -22 34 -28 16 C -34 -8 -24 -30 0 -30 Z"
          fill="#FF3B6B"
          stroke={OUT}
          strokeWidth={4}
        />
        <Path d="M -18 -28 L -6 -38 L 0 -27 L 8 -39 L 18 -28 L 4 -22 Z" fill="#2ECC71" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
        <Circle cx="-10" cy="-3" r="4" fill={OUT} />
        <Circle cx="10" cy="-3" r="4" fill={OUT} />
        <Path d="M -5 6 Q 0 12 5 6" fill="none" stroke={OUT} strokeWidth={2.8} strokeLinecap="round" />
        <Circle cx="-16" cy="14" r="2" fill="#FFE066" />
        <Circle cx="15" cy="16" r="2" fill="#FFE066" />
        <Circle cx="0" cy="24" r="2" fill="#FFE066" />
      </G>
    </G>
  );
}

function TransportCharacters() {
  return (
    <G>
      {/* Üst Sağ: Mini Sarı Uçak */}
      <G transform="translate(216, 86) rotate(-10)">
        <Path d="M -30 0 L 20 -10 C 34 -10 40 2 30 10 L -22 14 Z" fill="#FFD93D" stroke={OUT} strokeWidth={3.5} strokeLinejoin="round" />
        <Path d="M -6 -6 L 6 -24 L 16 -22 L 10 -6 Z" fill="#FF5A5F" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
        <Circle cx="10" cy="1" r="5" fill="#7DD3FC" stroke={OUT} strokeWidth={2.5} />
      </G>

      {/* Alt: Kırmızı Oyuncak Araba */}
      <G transform="translate(148, 146)">
        <Path
          d="M -58 18 V -4 C -58 -14 -48 -18 -38 -18 L -24 -40 H 22 L 40 -18 C 52 -18 60 -10 60 2 V 18 Z"
          fill="#FF4D4D"
          stroke={OUT}
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <Path d="M -19 -33 H 18 L 30 -17 H -28 Z" fill="#BAE6FD" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
        <Circle cx="-32" cy="20" r="16" fill="#334155" stroke={OUT} strokeWidth={4} />
        <Circle cx="-32" cy="20" r="7" fill="#E2E8F0" />
        <Circle cx="32" cy="20" r="16" fill="#334155" stroke={OUT} strokeWidth={4} />
        <Circle cx="32" cy="20" r="7" fill="#E2E8F0" />
        <Circle cx="52" cy="-2" r="6" fill="#FFE066" stroke={OUT} strokeWidth={2.5} />
      </G>
    </G>
  );
}

function DinoCharacters() {
  return (
    <G>
      {/* Sol: Uzun Boyunlu Sevimli Yeşil Dinozor */}
      <G transform="translate(138, 134)">
        <Path
          d="M -44 36 C -64 36 -66 16 -46 14 C -36 14 -28 2 -24 -22 C -22 -38 -10 -48 6 -48 C 22 -48 30 -36 26 -24 C 22 -14 8 -14 4 -6 C 18 -4 34 6 34 22 V 38 H 18 V 24 H 0 V 38 H -18 V 24 C -28 32 -36 36 -44 36 Z"
          fill="#2ECC71"
          stroke={OUT}
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <Circle cx="6" cy="-34" r="4.5" fill={OUT} />
        <Circle cx="4.5" cy="-35.5" r="1.6" fill="#FFFFFF" />
        <Path d="M 10 -24 Q 18 -20 22 -25" fill="none" stroke={OUT} strokeWidth={3} strokeLinecap="round" />
        <Circle cx="12" cy="8" r="6" fill="#A7F3D0" />
        <Circle cx="-4" cy="14" r="4.5" fill="#A7F3D0" />
        <Path d="M -22 -24 L -32 -30 L -22 -36" fill="#FF9F1C" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
        <Path d="M -24 -8 L -34 -14 L -24 -20" fill="#FF9F1C" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
      </G>

      {/* Sağ: Benekli Dinozor Yumurtası */}
      <G transform="translate(224, 146)">
        <Ellipse cx="0" cy="0" rx="22" ry="28" fill="#FEF3C7" stroke={OUT} strokeWidth={4} />
        <Circle cx="-7" cy="-8" r="5" fill="#FB923C" />
        <Circle cx="8" cy="4" r="6" fill="#38BDF8" />
        <Circle cx="-5" cy="14" r="4" fill="#A855F7" />
      </G>
    </G>
  );
}

function SpaceCharacters() {
  return (
    <G>
      {/* Sağ Üst: Halkalı Satürn Gezegeni */}
      <G transform="translate(228, 92)">
        <Circle cx="0" cy="0" r="20" fill="#FFB703" stroke={OUT} strokeWidth={3.5} />
        <Ellipse cx="0" cy="2" rx="34" ry="9" rotation={-18} origin="0, 2" fill="none" stroke="#38BDF8" strokeWidth={5} />
      </G>

      {/* Sol: Şirin Tüylü Uzay Canavarı */}
      <G transform="translate(136, 134)">
        <Path d="M -16 -36 L -22 -52" stroke={OUT} strokeWidth={4} strokeLinecap="round" />
        <Path d="M 16 -36 L 22 -52" stroke={OUT} strokeWidth={4} strokeLinecap="round" />
        <Circle cx="-22" cy="-54" r="6" fill="#FFE033" stroke={OUT} strokeWidth={3} />
        <Circle cx="22" cy="-54" r="6" fill="#FFE033" stroke={OUT} strokeWidth={3} />
        <Path
          d="M -38 36 C -46 18 -46 -18 -26 -34 C -10 -44 10 -44 26 -34 C 46 -18 46 18 38 36 C 24 44 -24 44 -38 36 Z"
          fill="#22D3EE"
          stroke={OUT}
          strokeWidth={4}
        />
        <Circle cx="0" cy="-10" r="14" fill="#FFFFFF" stroke={OUT} strokeWidth={3.5} />
        <Circle cx="0" cy="-10" r="7" fill="#7C3AED" />
        <Circle cx="-2" cy="-12" r="2.6" fill="#FFFFFF" />
        <Path d="M -16 14 Q 0 28 16 14" fill="#FF4D79" stroke={OUT} strokeWidth={3.5} strokeLinecap="round" />
        <Path d="M -9 16 L -5 22 L -1 17 Z" fill="#FFFFFF" />
        <Path d="M 1 17 L 5 22 L 9 16 Z" fill="#FFFFFF" />
      </G>
    </G>
  );
}

/** Kilitli evrenlerin üzerinde duran büyük şirin 3D asma kilit ikonu */
function CutePadlock() {
  return (
    <G transform="translate(226, 152)">
      <Circle cx="0" cy="14" r="36" fill="rgba(255,255,255,0.9)" stroke={OUT} strokeWidth={3} />
      <Path
        d="M -14 4 V -8 C -14 -18 14 -18 14 -8 V 4"
        fill="none"
        stroke="#94A3B8"
        strokeWidth={7}
        strokeLinecap="round"
      />
      <Path
        d="M -14 4 V -8 C -14 -18 14 -18 14 -8 V 4"
        fill="none"
        stroke={OUT}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <Rect x="-21" y="2" width="42" height="33" rx="10" fill="#FFB800" stroke={OUT} strokeWidth={3.5} />
      <Rect x="-17" y="6" width="14" height="5" rx="2.5" fill="#FFF3B0" opacity={0.85} />
      <Circle cx="0" cy="16" r="4.5" fill={OUT} />
      <Path d="M -3 19 H 3 L 4.5 28 H -4.5 Z" fill={OUT} />
    </G>
  );
}

/** Tek bir evren adası kartı: boya sıçraması + karakterler + (varsa) şirin kilit. */
export const UniverseIsland = memo(function UniverseIsland({
  universe,
  width,
  height,
}: {
  universe: UniverseDef;
  width: number;
  height: number;
}) {
  const gradId = `splash-grad-${universe.id}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 320 250" preserveAspectRatio="xMidYMid meet">
      <Defs>
        <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={universe.splashTop} />
          <Stop offset="100%" stopColor={universe.splashBottom} />
        </LinearGradient>
      </Defs>

      {/* Boya sıçraması 3D alt gölgesi */}
      <G transform="translate(0, 10)">
        <Path d={SPLASH_D} fill={universe.splashShadow} />
      </G>

      {/* Boya sıçraması ana gövdesi */}
      <Path d={SPLASH_D} fill={`url(#${gradId})`} stroke="#FFFFFF" strokeWidth={5} strokeLinejoin="round" />

      {/* Küçük etraf boya damlaları */}
      <Circle cx="24" cy="76" r="10" fill={universe.splashTop} stroke="#FFFFFF" strokeWidth={3} />
      <Circle cx="288" cy="64" r="9" fill={universe.splashBottom} stroke="#FFFFFF" strokeWidth={3} />
      <Circle cx="44" cy="204" r="8" fill={universe.splashBottom} stroke="#FFFFFF" strokeWidth={3} />
      <Circle cx="274" cy="198" r="11" fill={universe.splashTop} stroke="#FFFFFF" strokeWidth={3} />

      {/* İç parlama vurgusu */}
      <Ellipse cx="155" cy="72" rx="54" ry="12" fill="#FFFFFF" opacity={0.22} />

      {/* Evren karakter önizlemeleri */}
      {universe.id === 'animals' && <AnimalsCharacters />}
      {universe.id === 'magic' && <MagicCharacters />}
      {universe.id === 'food' && <FoodCharacters />}
      {universe.id === 'transport' && <TransportCharacters />}
      {universe.id === 'dinos' && <DinoCharacters />}
      {universe.id === 'space' && <SpaceCharacters />}

      {/* Kilitli evrenler için büyük şirin kilit */}
      {universe.locked && <CutePadlock />}
    </Svg>
  );
});

/** Hafif kavisli, kalın koyu konturlu çocuk dostu evren başlığı. */
export const ArchedTitle = memo(function ArchedTitle({
  text,
  color,
  fontSize,
}: {
  text: string;
  color: string;
  fontSize: number;
}) {
  const chars = Array.from(text);
  const mid = (chars.length - 1) / 2;
  const maxMid = Math.max(1, mid);

  return (
    <View style={styles.titleRow} pointerEvents="none">
      {chars.map((ch, idx) => {
        const norm = (idx - mid) / maxMid;
        const lift = norm * norm * (fontSize * 0.24);
        const tilt = norm * 6.5;
        return (
          <View
            key={`${idx}-${ch}`}
            style={{
              transform: [{ translateY: lift }, { rotate: `${tilt}deg` }],
            }}
          >
            {/* 4 yönlü kalın koyu dış kontur + alt gölge */}
            <Text style={[styles.outline, { fontSize, top: -2, left: -2 }]}>{ch}</Text>
            <Text style={[styles.outline, { fontSize, top: -2, left: 2 }]}>{ch}</Text>
            <Text style={[styles.outline, { fontSize, top: 2, left: -2 }]}>{ch}</Text>
            <Text style={[styles.outline, { fontSize, top: 2, left: 2 }]}>{ch}</Text>
            <Text style={[styles.outline, { fontSize, top: 5, left: 0 }]}>{ch}</Text>
            <Text style={[styles.fgChar, { fontSize, color }]}>{ch}</Text>
          </View>
        );
      })}
    </View>
  );
});

const CLOUDS = [
  { top: 0.08, scale: 1.05, dur: 28000, start: 0.12, opacity: 0.88 },
  { top: 0.18, scale: 0.72, dur: 38000, start: 0.65, opacity: 0.72 },
  { top: 0.34, scale: 0.9, dur: 32000, start: 0.38, opacity: 0.78 },
  { top: 0.56, scale: 1.15, dur: 42000, start: 0.82, opacity: 0.82 },
  { top: 0.72, scale: 0.8, dur: 25000, start: 0.24, opacity: 0.75 },
  { top: 0.12, scale: 0.65, dur: 34000, start: 0.92, opacity: 0.68 },
];

function DriftingCloud({
  cfg,
  w,
  h,
}: {
  cfg: (typeof CLOUDS)[number];
  w: number;
  h: number;
}) {
  const cw = Math.round(160 * cfg.scale);
  const ch = Math.round(86 * cfg.scale);
  const span = w + cw * 2;
  const x = useSharedValue(cfg.start * span - cw);

  useEffect(() => {
    const firstFrac = 1 - cfg.start;
    x.value = cfg.start * span - cw;
    x.value = withTiming(w + cw, { duration: Math.max(1000, cfg.dur * firstFrac), easing: Easing.linear }, () => {
      x.value = -cw;
      x.value = withRepeat(withTiming(w + cw, { duration: cfg.dur, easing: Easing.linear }), -1);
    });
  }, [cfg.dur, cfg.start, cw, span, w, x]);

  const anim = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          top: Math.round(h * cfg.top),
          left: 0,
          opacity: cfg.opacity,
        },
        anim,
      ]}
    >
      <Svg width={cw} height={ch} viewBox="0 0 160 86">
        <Path
          d="M 28 70 C 12 70 6 54 18 44 C 18 24 42 14 58 26 C 68 8 102 8 112 28 C 134 24 148 44 136 60 C 142 68 134 70 124 70 Z"
          fill="#FFFFFF"
        />
      </Svg>
    </Animated.View>
  );
}

/** Yumuşak gökyüzü mavisi tonlarında, hafifçe süzülen bulutlu arka plan. */
export function DriftingSkyBackground({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  return (
    <View style={styles.skyRoot}>
      <View style={styles.horizonGlow} pointerEvents="none" />
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {CLOUDS.map((c, idx) => (
          <DriftingCloud key={idx} cfg={c} w={width} h={height} />
        ))}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  skyRoot: {
    flex: 1,
    backgroundColor: '#76D3FF',
    overflow: 'hidden',
  },
  horizonGlow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '42%',
    backgroundColor: '#AEE8FF',
    opacity: 0.65,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  outline: {
    position: 'absolute',
    fontFamily: FONT.bold,
    color: '#261B47',
  },
  fgChar: {
    fontFamily: FONT.bold,
  },
});
