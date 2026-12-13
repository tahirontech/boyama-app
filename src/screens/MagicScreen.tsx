import { Ionicons } from '@expo/vector-icons';
import {
  BlurMask,
  Canvas,
  Circle as SkiaCircle,
  Fill,
  FillType,
  Group,
  Image as SkiaImage,
  PaintStyle,
  Path,
  Skia,
  type SkImage,
  type SkPath,
} from '@shopify/react-native-skia';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, PanResponder, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle as SvgCircle, Path as SvgPath, Rect as SvgRect } from 'react-native-svg';
import { getDrawing } from '../assets/drawings';
import type { Matrix } from '../assets/drawings/types';
import { Confetti } from '../components/Confetti';
import { FunBackground } from '../components/FunBackground';
import { PremiumModal } from '../components/HomeModals';
import { ToyButton } from '../components/ToyButton';
import { soft, success, tap } from '../lib/feedback';
import { useSound } from '../lib/sound';
import { COLORS, FONT } from '../theme';

interface SurprisePreset {
  id: string;
  drawingId: string;
  title: string;
  bg: string;
  fills: Record<string, string>;
  rosyCheeks?: boolean;
  premium?: boolean;
  cardColor: string;
}

/** 2 ücretsiz sürpriz (Şeker Kedi & Neşeli Penguen) + 4 kilitli/premium sürpriz. */
const SURPRISE_PRESETS: SurprisePreset[] = [
  {
    id: 'sugar-cat',
    drawingId: 'cat',
    title: 'Şeker Kedi',
    bg: '#FFF4D9',
    cardColor: '#FFE5B4',
    fills: { r1: '#FFB347' },
    rosyCheeks: true,
  },
  {
    id: 'happy-penguin',
    drawingId: 'penguin',
    title: 'Neşeli Penguen',
    bg: '#E0F7FF',
    cardColor: '#CBEFFF',
    fills: {
      r1: '#2B3A67',
      r2: '#2B3A67',
      r3: '#FF9F1C',
      r4: '#FF9F1C',
      r5: '#2B3A67',
      r6: '#FFFDF7',
      r7: '#BAE6FD',
      r8: '#FFFFFF',
      r9: '#BAE6FD',
      r10: '#FFFFFF',
      r11: '#FFB703',
    },
  },
  {
    id: 'rainbow-jelly',
    drawingId: 'jelly',
    title: 'Gökkuşağı Jöle',
    bg: '#FFF8E7',
    cardColor: '#FFE8F5',
    premium: true,
    fills: {
      r1: '#FFD93D',
      r2: '#FF9F1C',
      r3: '#FF5FA8',
      r4: '#FF5FA8',
      r5: '#FF9F1C',
      r6: '#FFD93D',
      r7: '#38D97A',
      r8: '#38BDF8',
    },
  },
  {
    id: 'cotton-cat',
    drawingId: 'cat',
    title: 'Pamuk Prenses Kedi',
    bg: '#F5EBFF',
    cardColor: '#EAD8FF',
    premium: true,
    fills: { r1: '#E9D5FF' },
    rosyCheeks: true,
  },
  {
    id: 'berry-jelly',
    drawingId: 'jelly',
    title: 'Çilekli Jöle',
    bg: '#FFEBF3',
    cardColor: '#FFD6E7',
    premium: true,
    fills: {
      r1: '#FF85B3',
      r2: '#FF4D79',
      r3: '#FF85B3',
      r4: '#FF5C8A',
      r5: '#FF85B3',
      r6: '#FF3B6B',
      r7: '#FF85B3',
      r8: '#FF5C8A',
    },
  },
  {
    id: 'ice-penguin',
    drawingId: 'penguin',
    title: 'Buz Mavisi Penguen',
    bg: '#ECFDF5',
    cardColor: '#D1FAE5',
    premium: true,
    fills: {
      r1: '#3B6FF0',
      r2: '#3B6FF0',
      r3: '#FF8C1A',
      r4: '#FF8C1A',
      r5: '#3B6FF0',
      r6: '#FFF9EB',
      r7: '#DDD6FE',
      r8: '#FFFFFF',
      r9: '#DDD6FE',
      r10: '#FFFFFF',
      r11: '#FFA800',
    },
  },
];

const FREE_INDICES = SURPRISE_PRESETS.map((p, i) => (p.premium ? -1 : i)).filter((i) => i >= 0);

const GRID_COLS = 28;
const GRID_ROWS = 20;
const TOTAL_CELLS = GRID_COLS * GRID_ROWS;
const REVEAL_THRESHOLD = 0.75;
const ZONE_MIN = 0.09;
const ZONE_SPAN = 0.82;

const CLOUD_W = 512;
const CLOUD_H = 384;
let cachedCloudImg: SkImage | null = null;

function rand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Pastel + simli rüya bulut örtüsü (harici görsel bağımlılığı olmadan tek sefer üretilip önbelleğe alınır). */
function getCloudCoverImage(): SkImage | null {
  if (cachedCloudImg) return cachedCloudImg;

  const surface = Skia.Surface.Make(CLOUD_W, CLOUD_H);
  if (!surface) return null;

  const canvas = surface.getCanvas();
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setStyle(PaintStyle.Fill);

  // Temel pastel lavanta gökyüzü
  paint.setColor(Skia.Color('#DDD6FE'));
  canvas.drawRect(Skia.XYWHRect(0, 0, CLOUD_W, CLOUD_H), paint);

  // Yumuşak pastel bulut kümeleri
  const pastelPalette = ['#FBCFE8', '#BAE6FD', '#EDE9FE', '#FEF3C7', '#FFFFFF'];
  for (let i = 0; i < 68; i++) {
    const cx = rand(i * 3 + 1) * CLOUD_W;
    const cy = rand(i * 3 + 2) * CLOUD_H;
    const r = 38 + rand(i * 3 + 3) * 66;
    const col = pastelPalette[i % pastelPalette.length];
    paint.setColor(Skia.Color(col));
    paint.setAlphaf(col === '#FFFFFF' ? 0.68 : 0.78);
    canvas.drawCircle(cx, cy, r, paint);
  }

  // Ön planda kabarık beyaz bulut yastıkları
  paint.setColor(Skia.Color('#FFFFFF'));
  for (let i = 0; i < 36; i++) {
    const cx = rand(200 + i * 5 + 1) * CLOUD_W;
    const cy = rand(200 + i * 5 + 2) * CLOUD_H;
    const r = 24 + rand(200 + i * 5 + 3) * 40;
    paint.setAlphaf(0.45 + rand(200 + i * 5 + 4) * 0.4);
    canvas.drawCircle(cx, cy, r, paint);
  }

  // ~140 ışıltılı beyaz ve altın sim noktaları
  for (let i = 0; i < 140; i++) {
    const sx = rand(500 + i * 4 + 1) * CLOUD_W;
    const sy = rand(500 + i * 4 + 2) * CLOUD_H;
    const sr = 1.3 + rand(500 + i * 4 + 3) * 2.6;
    const isGold = i % 3 === 0;
    paint.setColor(Skia.Color(isGold ? '#FDE047' : '#FFFFFF'));
    paint.setAlphaf(0.75 + rand(500 + i * 4 + 4) * 0.25);
    canvas.drawCircle(sx, sy, sr, paint);
  }

  // ~18 adet 4 köşeli yıldız parıltısı (✦)
  for (let i = 0; i < 18; i++) {
    const cx = 24 + rand(900 + i * 3 + 1) * (CLOUD_W - 48);
    const cy = 24 + rand(900 + i * 3 + 2) * (CLOUD_H - 48);
    const s = 6 + rand(900 + i * 3 + 3) * 7;
    const starPath = Skia.Path.MakeFromSVGString(
      `M${cx} ${cy - s}L${cx + s * 0.28} ${cy - s * 0.28}L${cx + s} ${cy}L${cx + s * 0.28} ${cy + s * 0.28}L${cx} ${cy + s}L${cx - s * 0.28} ${cy + s * 0.28}L${cx - s} ${cy}L${cx - s * 0.28} ${cy - s * 0.28}Z`
    );
    if (!starPath) continue;
    paint.setColor(Skia.Color(i % 2 === 0 ? '#FFFFFF' : '#FDE047'));
    paint.setAlphaf(0.92);
    canvas.drawPath(starPath, paint);
  }

  surface.flush();
  cachedCloudImg = surface.makeImageSnapshot();
  return cachedCloudImg;
}

const toMatrix = (m: Matrix) => Skia.Matrix([m[0], m[2], m[4], m[1], m[3], m[5], 0, 0, 1]);

function buildRegionPath(l: { d: string; transform?: Matrix; fillRule?: 'evenodd' }): SkPath {
  const path = Skia.Path.MakeFromSVGString(l.d) ?? Skia.Path.Make();
  if (l.transform) path.transform(toMatrix(l.transform));
  if (l.fillRule === 'evenodd') path.setFillType(FillType.EvenOdd);
  return path;
}

const getBrushDiameter = (w: number, h: number) => Math.max(96, Math.round(Math.min(w, h) * 0.21));

function buildCombinedScratchPath(strokes: number[][]): SkPath {
  const path = Skia.Path.Make();
  for (const p of strokes) {
    if (p.length < 2) continue;
    path.moveTo(p[0], p[1]);
    if (p.length < 4) {
      path.lineTo(p[0] + 0.5, p[1]);
      continue;
    }
    for (let i = 2; i < p.length - 2; i += 2) {
      path.quadTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
    }
    path.lineTo(p[p.length - 2], p[p.length - 1]);
  }
  return path;
}

interface FingerSparkle {
  id: number;
  x: number;
  y: number;
  glyph: string;
}

function SparklePop({ item }: { item: FingerSparkle }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 480, easing: Easing.out(Easing.quad) });
  }, [t]);

  const driftX = useMemo(() => ((item.id % 7) - 3) * 8, [item.id]);
  const st = useAnimatedStyle(() => ({
    opacity: 1 - t.value,
    transform: [
      { translateX: driftX * t.value },
      { translateY: -26 * t.value },
      { scale: 0.7 + 0.65 * (1 - Math.abs(t.value - 0.35)) },
    ],
  }));

  return (
    <Animated.View style={[{ position: 'absolute', left: item.x - 13, top: item.y - 14 }, st]} pointerEvents="none">
      <Text style={{ fontSize: 24 }}>{item.glyph}</Text>
    </Animated.View>
  );
}

interface WandTrail {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
}

/** Değnek ucundan çıkan ve hızla sönen minik sarı parıltı noktası */
function WandTrailDot({ item }: { item: WandTrail }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) });
  }, [t]);

  const st = useAnimatedStyle(() => ({
    opacity: 0.9 * (1 - t.value),
    transform: [{ scale: 1 - 0.75 * t.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: item.x - item.size / 2,
          top: item.y - item.size / 2,
          width: item.size,
          height: item.size,
          borderRadius: item.size / 2,
          backgroundColor: item.color,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.85)',
        },
        st,
      ]}
    />
  );
}

/** Kalın konturlu, yıldızlı sevimli sihirli değnek SVG'si (yıldız ucu ~(14, 14) noktasında) */
function MagicWandSvg({ size = 64 }: { size?: number }) {
  const out = '#3B2E5A';
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {/* Pembe-mor değnek sapı */}
      <SvgPath d="M 22 22 L 54 54" stroke={out} strokeWidth={11} strokeLinecap="round" />
      <SvgPath d="M 22 22 L 54 54" stroke="#EC4899" strokeWidth={6.5} strokeLinecap="round" />
      <SvgPath d="M 28 28 L 33 33 M 38 38 L 43 43 M 47 47 L 51 51" stroke="#FDE047" strokeWidth={3} strokeLinecap="round" />
      {/* Altın yıldız (ucun merkezi ~18,18 -> dış ucu ~14,14) */}
      <SvgPath
        d="M 18 4 L 22.4 12.8 L 32 14.2 L 25 21 L 26.6 30.6 L 18 26 L 9.4 30.6 L 11 21 L 4 14.2 L 13.6 12.8 Z"
        fill="#FFD23F"
        stroke={out}
        strokeWidth={3}
      />
      {/* Yıldız içi parlama + minik sevimli göz */}
      <SvgCircle cx="16" cy="14" r="2.6" fill="#FFFBEB" opacity={0.9} />
    </Svg>
  );
}

const SPARKLE_GLYPHS = ['✨', '⭐', '🌟'];

// eslint-disable-next-line @typescript-eslint/no-require-imports
const GIFT_BOX_IMG = require('../../assets/gift_box.png');

/** Kilitli hediye kutularının ön yüzünde duran sevimli altın sarısı asma kilit SVG'si */
function GoldPadlockSvg({ size }: { size: number }) {
  const out = '#3B2E5A';
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <SvgPath
        d="M 20 27 V 18 C 20 8 44 8 44 18 V 27"
        fill="none"
        stroke="#CBD5E1"
        strokeWidth={7.5}
        strokeLinecap="round"
      />
      <SvgPath
        d="M 20 27 V 18 C 20 8 44 8 44 18 V 27"
        fill="none"
        stroke={out}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <SvgRect x="13" y="25" width="38" height="30" rx="9" fill="#FFB800" stroke={out} strokeWidth={3.5} />
      <SvgRect x="17" y="29" width="14" height="5" rx="2.5" fill="#FFF3B0" opacity={0.85} />
      <SvgCircle cx="32" cy="38" r="4.2" fill={out} />
      <SvgPath d="M 29.2 41 H 34.8 L 36.2 49 H 27.8 Z" fill={out} />
    </Svg>
  );
}

const AMBIENT_SPARKLES = [
  { left: '4%', top: '24%', glyph: '✨', size: 22, color: '#FFD23F', dur: 1700, delay: 0 },
  { left: '6%', top: '76%', dot: true, size: 12, color: '#FF6FB5', dur: 2100, delay: 300 },
  { right: '4%', top: '26%', glyph: '⭐', size: 20, color: '#FFD23F', dur: 1900, delay: 450 },
  { right: '6%', top: '74%', dot: true, size: 13, color: '#38BDF8', dur: 2000, delay: 150 },
  { left: '14%', bottom: '3%', dot: true, size: 11, color: '#3DD68C', dur: 1850, delay: 600 },
  { right: '15%', bottom: '3%', glyph: '✨', size: 19, color: '#FFB800', dur: 1650, delay: 250 },
  { left: '48%', bottom: '2%', dot: true, size: 10, color: '#F472B6', dur: 2200, delay: 500 },
];

function AmbientSparkleItem({ cfg }: { cfg: (typeof AMBIENT_SPARKLES)[number] }) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withDelay(
      cfg.delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: cfg.dur, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: cfg.dur, easing: Easing.inOut(Easing.sin) })
        ),
        -1
      )
    );
  }, [cfg.delay, cfg.dur, pulse]);

  const anim = useAnimatedStyle(() => ({
    opacity: 0.45 + 0.55 * pulse.value,
    transform: [{ translateY: -8 * pulse.value }, { scale: 0.85 + 0.3 * pulse.value }],
  }));

  const posStyle: Record<string, string> = {};
  if (cfg.left) posStyle.left = cfg.left;
  if (cfg.right) posStyle.right = cfg.right;
  if (cfg.top) posStyle.top = cfg.top;
  if (cfg.bottom) posStyle.bottom = cfg.bottom;

  return (
    <Animated.View style={[{ position: 'absolute', ...posStyle }, anim]} pointerEvents="none">
      {cfg.dot ? (
        <View
          style={{
            width: cfg.size,
            height: cfg.size,
            borderRadius: cfg.size / 2,
            backgroundColor: cfg.color,
            borderWidth: 1.5,
            borderColor: '#FFFFFF',
          }}
        />
      ) : (
        <Text style={{ fontSize: cfg.size }}>{cfg.glyph}</Text>
      )}
    </Animated.View>
  );
}

/** Seçim ekranının kenar/alt boşluklarında süzülen minik parıltı ve konfetiler */
function AmbientSelectSparkles() {
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 1 }]} pointerEvents="none">
      {AMBIENT_SPARKLES.map((cfg, idx) => (
        <AmbientSparkleItem key={idx} cfg={cfg} />
      ))}
    </View>
  );
}

/** Sürpriz seçim gridindeki hediye kutusu kartı */
function GiftMysteryCard({
  item,
  index,
  cardH,
  giftSize,
  compact,
  onPress,
}: {
  item: SurprisePreset;
  index: number;
  cardH: number;
  giftSize: number;
  compact: boolean;
  onPress: () => void;
}) {
  const breathe = useSharedValue(0);
  const press = useSharedValue(1);

  useEffect(() => {
    breathe.value = withDelay(
      index * 160,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1350, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1350, easing: Easing.inOut(Easing.sin) })
        ),
        -1
      )
    );
  }, [breathe, index]);

  const giftAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: 4 - 8 * breathe.value },
      { scale: (1 + 0.035 * breathe.value) * press.value },
    ],
  }));

  const locked = Boolean(item.premium);

  return (
    <Animated.View entering={FadeInUp.delay(index * 65).springify()} style={[styles.mysteryCell, { height: cardH }]}>
      <Pressable
        onPressIn={() => (press.value = withSpring(0.93, { damping: 14 }))}
        onPressOut={() => (press.value = withSpring(1, { damping: 7, stiffness: 260 }))}
        onPress={onPress}
        style={[
          styles.mysteryCard,
          { backgroundColor: item.cardColor },
          locked && styles.mysteryCardLocked,
        ]}
        accessibilityRole="button"
        accessibilityLabel={locked ? `${item.title} Kilitli` : `${item.title} Ücretsiz`}
      >
        {/* Ücretsiz kartlarda hediye kutusunun arkasında tatlı parlama */}
        {!locked && (
          <View
            pointerEvents="none"
            style={[
              styles.giftBackGlow,
              {
                width: Math.round(giftSize * 0.92),
                height: Math.round(giftSize * 0.92),
                borderRadius: Math.round(giftSize * 0.46),
              },
            ]}
          />
        )}

        {/* Nefes alan / süzülen hediye kutusu + kilitliyse tam ortasında yuvarlak altın kilit rozeti */}
        <Animated.View style={[styles.giftCenterWrap, { marginBottom: compact ? 16 : 22 }, giftAnimStyle]}>
          <Image
            source={GIFT_BOX_IMG}
            resizeMode="contain"
            style={{
              width: giftSize,
              height: giftSize,
              opacity: locked ? 0.8 : 1,
            }}
          />
          {locked && (
            <View style={styles.centerLockOverlay} pointerEvents="none">
              <View style={styles.centerLockBadge}>
                <GoldPadlockSvg size={28} />
              </View>
            </View>
          )}
        </Animated.View>

        {locked ? (
          <View style={[styles.mysteryLockedChip, compact && styles.mysteryBadgeCompact]}>
            <Text style={[styles.mysteryLockedText, compact && { fontSize: 12 }]}>🔒 Aç</Text>
          </View>
        ) : (
          <View style={[styles.mysteryFreeBadge, compact && styles.mysteryBadgeCompact]}>
            <Text style={[styles.mysteryFreeText, compact && { fontSize: 12.5 }]}>Ücretsiz ✨</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

export default function MagicScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ quick?: string }>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { play } = useSound();

  const isQuick = params.quick === '1';
  const [stage, setStage] = useState<'select' | 'play'>(() => (isQuick ? 'play' : 'select'));
  const [showPremium, setShowPremium] = useState(false);
  const [presetIdx, setPresetIdx] = useState(() => FREE_INDICES[Math.floor(Math.random() * FREE_INDICES.length)] ?? 0);
  const preset = SURPRISE_PRESETS[presetIdx];
  const drawing = getDrawing(preset.drawingId)!;

  const [size, setSize] = useState({ w: 1, h: 1 });
  const sizeRef = useRef(size);
  sizeRef.current = size;

  const [scratchPath, setScratchPath] = useState<SkPath>(() => Skia.Path.Make());
  const [progress, setProgress] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [cloudAlpha, setCloudAlpha] = useState(1);
  const [confettiSeed, setConfettiSeed] = useState(0);
  const [sparkles, setSparkles] = useState<FingerSparkle[]>([]);
  const [wandTrails, setWandTrails] = useState<WandTrail[]>([]);
  const [roundKey, setRoundKey] = useState(0);

  const strokesRef = useRef<number[][]>([]);
  const activeStrokeRef = useRef<number[] | null>(null);
  const autoStrokeRef = useRef<number[] | null>(null);
  const gridRef = useRef<Uint8Array>(new Uint8Array(TOTAL_CELLS));
  const clearedCountRef = useRef(0);
  const revealedRef = useRef(false);
  const userTouchedRef = useRef(false);
  const isTouchingRef = useRef(false);
  const rafPathRef = useRef<number | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const wandRafRef = useRef<number | null>(null);
  const startTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSparklePosRef = useRef({ x: -999, y: -999 });
  const lastSoundAtRef = useRef(0);
  const sparkleSeqRef = useRef(1);
  const lastTrailAtRef = useRef(0);
  const trailSeqRef = useRef(1);

  const wandX = useSharedValue(0);
  const wandY = useSharedValue(0);
  const wandTilt = useSharedValue(0);
  const wandOpacity = useSharedValue(0);

  const wandAnimStyle = useAnimatedStyle(() => ({
    opacity: wandOpacity.value,
    transform: [
      { translateX: wandX.value },
      { translateY: wandY.value },
      { rotate: `${wandTilt.value}deg` },
    ],
  }));

  // Sürpriz karakter zıplama & sallanma (squash & stretch + wiggle) animasyonu
  const ty = useSharedValue(0);
  const sx = useSharedValue(1);
  const sy = useSharedValue(1);
  const rot = useSharedValue(0);

  const runJoyJump = useCallback(() => {
    const outQ = Easing.out(Easing.quad);
    const inQ = Easing.in(Easing.quad);
    const ioS = Easing.inOut(Easing.sin);

    ty.value = withSequence(
      withTiming(10, { duration: 85, easing: outQ }),
      withTiming(-22, { duration: 210, easing: outQ }),
      withTiming(-12, { duration: 140, easing: ioS }),
      withTiming(5, { duration: 165, easing: inQ }),
      withTiming(-19, { duration: 205, easing: outQ }),
      withTiming(-10, { duration: 140, easing: ioS }),
      withTiming(4, { duration: 160, easing: inQ }),
      withTiming(-16, { duration: 195, easing: outQ }),
      withTiming(-8, { duration: 135, easing: ioS }),
      withTiming(4, { duration: 155, easing: inQ }),
      withSpring(0, { damping: 9, stiffness: 185 })
    );

    sx.value = withSequence(
      withTiming(1.08, { duration: 85 }),
      withTiming(0.93, { duration: 210 }),
      withTiming(0.98, { duration: 140 }),
      withTiming(1.07, { duration: 165 }),
      withTiming(0.94, { duration: 205 }),
      withTiming(0.98, { duration: 140 }),
      withTiming(1.06, { duration: 160 }),
      withTiming(0.95, { duration: 195 }),
      withTiming(0.98, { duration: 135 }),
      withTiming(1.05, { duration: 155 }),
      withSpring(1, { damping: 8, stiffness: 190 })
    );

    sy.value = withSequence(
      withTiming(0.91, { duration: 85 }),
      withTiming(1.07, { duration: 210 }),
      withTiming(1.02, { duration: 140 }),
      withTiming(0.93, { duration: 165 }),
      withTiming(1.06, { duration: 205 }),
      withTiming(1.02, { duration: 140 }),
      withTiming(0.94, { duration: 160 }),
      withTiming(1.05, { duration: 195 }),
      withTiming(1.01, { duration: 135 }),
      withTiming(0.95, { duration: 155 }),
      withSpring(1, { damping: 8, stiffness: 190 })
    );

    rot.value = withSequence(
      withTiming(0, { duration: 85 }),
      withTiming(-5.5, { duration: 210, easing: ioS }),
      withTiming(5, { duration: 140, easing: ioS }),
      withTiming(-2, { duration: 165, easing: ioS }),
      withTiming(5.5, { duration: 205, easing: ioS }),
      withTiming(-4.5, { duration: 140, easing: ioS }),
      withTiming(2, { duration: 160, easing: ioS }),
      withTiming(-4.5, { duration: 195, easing: ioS }),
      withTiming(3.5, { duration: 135, easing: ioS }),
      withSpring(0, { damping: 9, stiffness: 185 })
    );
  }, [rot, sx, sy, ty]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: ty.value },
      { rotate: `${rot.value}deg` },
      { scaleX: sx.value },
      { scaleY: sy.value },
    ],
  }));

  const cloudImg = useMemo(() => getCloudCoverImage(), []);
  const cloudLayerPaint = useMemo(() => {
    const p = Skia.Paint();
    p.setAlphaf(cloudAlpha);
    return p;
  }, [cloudAlpha]);

  const [vx, vy, vw, vh] = useMemo(() => drawing.viewBox.split(/[\s,]+/).map(Number), [drawing.viewBox]);

  const built = useMemo(() => {
    const layers = drawing.layers.map((l) => ({
      kind: l.kind,
      id: l.kind === 'region' ? l.id : undefined,
      fill: l.kind === 'region' ? (preset.fills[l.id] ?? '#FFFFFF') : l.fill,
      path: buildRegionPath(l),
    }));
    const lines = drawing.lines.map((ln) => ({
      path: Skia.Path.MakeFromSVGString(ln.d) ?? Skia.Path.Make(),
      matrix: ln.transform ? toMatrix(ln.transform) : null,
      stroke: ln.stroke,
      width: ln.strokeWidth ?? 1,
      join: ln.linejoin ?? 'round',
      cap: ln.linecap ?? 'round',
    }));
    return { layers, lines };
  }, [drawing, preset]);

  const pad = 18;
  const aw = Math.max(1, size.w - pad * 2);
  const ah = Math.max(1, size.h - pad * 2);
  const s0 = Math.min(aw / vw, ah / vh);
  const fitTransform = [
    { translateX: pad + (aw - vw * s0) / 2 - vx * s0 },
    { translateY: pad + (ah - vh * s0) / 2 - vy * s0 },
    { scale: s0 },
  ];

  const brushPx = getBrushDiameter(size.w, size.h);

  const clearWandTimers = useCallback(() => {
    if (startTimerRef.current != null) {
      clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
    if (idleTimerRef.current != null) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    if (wandRafRef.current != null) {
      cancelAnimationFrame(wandRafRef.current);
      wandRafRef.current = null;
    }
  }, []);

  const stopWandHint = useCallback(() => {
    clearWandTimers();
    autoStrokeRef.current = null;
    wandOpacity.value = withTiming(0, { duration: 180 });
  }, [clearWandTimers, wandOpacity]);

  const emitWandTrail = useCallback((x: number, y: number) => {
    const now = Date.now();
    if (now - lastTrailAtRef.current < 110) return;
    lastTrailAtRef.current = now;
    const id = trailSeqRef.current++;
    setWandTrails((prev) => [
      ...prev.slice(-9),
      {
        id,
        x,
        y,
        size: 8 + (id % 3) * 3,
        color: id % 2 === 0 ? '#FFE033' : '#FFF3B0',
      },
    ]);
  }, []);

  const startIdleLoop = useCallback(
    (cx: number, cy: number, spanX: number, spanY: number, startOffsetY = 0) => {
      if (wandRafRef.current != null) {
        cancelAnimationFrame(wandRafRef.current);
        wandRafRef.current = null;
      }
      const idleStart = Date.now();
      const tick = () => {
        if (revealedRef.current || isTouchingRef.current) {
          wandRafRef.current = null;
          return;
        }
        const elapsed = Date.now() - idleStart;
        const phase = (elapsed / 2200) * Math.PI * 2;
        const blend = Math.min(1, elapsed / 260);
        const x = cx + Math.sin(phase) * (spanX * 1.15);
        const y = cy + Math.sin(phase * 2) * (spanY * 0.85) + (1 - blend) * startOffsetY;
        wandX.value = x;
        wandY.value = y;
        wandTilt.value = Math.cos(phase) * 14;
        emitWandTrail(x, y);
        wandRafRef.current = requestAnimationFrame(tick);
      };
      wandRafRef.current = requestAnimationFrame(tick);
    },
    [emitWandTrail, wandTilt, wandX, wandY]
  );

  const schedulePathSync = useCallback(() => {
    if (rafPathRef.current != null) return;
    rafPathRef.current = requestAnimationFrame(() => {
      rafPathRef.current = null;
      setScratchPath(buildCombinedScratchPath(strokesRef.current));
    });
  }, []);

  const triggerReveal = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    stopWandHint();
    setWandTrails([]);
    setRevealed(true);
    setProgress(1);
    setConfettiSeed(Date.now());
    success();
    play('celebrate');
    runJoyJump();

    const start = Date.now();
    const dur = 420;
    const step = () => {
      const elapsed = Date.now() - start;
      const t = Math.min(1, elapsed / dur);
      setCloudAlpha(1 - t);
      if (t < 1) {
        fadeRafRef.current = requestAnimationFrame(step);
      } else {
        fadeRafRef.current = null;
      }
    };
    fadeRafRef.current = requestAnimationFrame(step);
  }, [play, runJoyJump, stopWandHint]);

  const stampCoverageSegment = useCallback(
    (x0: number, y0: number, x1: number, y1: number) => {
      if (revealedRef.current) return;
      const { w, h } = sizeRef.current;
      if (w <= 1 || h <= 1) return;

      const curBrush = getBrushDiameter(w, h);
      const r = curBrush * 0.54;
      const r2 = r * r;
      const dist = Math.hypot(x1 - x0, y1 - y0);
      const steps = Math.max(1, Math.ceil(dist / Math.max(12, r * 0.45)));
      const grid = gridRef.current;

      const zw = w * ZONE_SPAN;
      const zh = h * ZONE_SPAN;
      const zox = w * ZONE_MIN;
      const zoy = h * ZONE_MIN;
      const cellW = zw / GRID_COLS;
      const cellH = zh / GRID_ROWS;

      let added = 0;
      for (let st = 0; st <= steps; st++) {
        const t = st / steps;
        const cx = x0 + (x1 - x0) * t;
        const cy = y0 + (y1 - y0) * t;

        const cMin = Math.max(0, Math.floor((cx - r - zox) / cellW));
        const cMax = Math.min(GRID_COLS - 1, Math.floor((cx + r - zox) / cellW));
        const rMin = Math.max(0, Math.floor((cy - r - zoy) / cellH));
        const rMax = Math.min(GRID_ROWS - 1, Math.floor((cy + r - zoy) / cellH));

        for (let row = rMin; row <= rMax; row++) {
          const py = zoy + (row + 0.5) * cellH;
          const dy = py - cy;
          const rowOff = row * GRID_COLS;
          for (let col = cMin; col <= cMax; col++) {
            const idx = rowOff + col;
            if (grid[idx] === 1) continue;
            const px = zox + (col + 0.5) * cellW;
            const dx = px - cx;
            if (dx * dx + dy * dy <= r2) {
              grid[idx] = 1;
              added++;
            }
          }
        }
      }

      if (added > 0) {
        clearedCountRef.current += added;
        const rawRatio = clearedCountRef.current / TOTAL_CELLS;
        setProgress(Math.min(1, rawRatio / REVEAL_THRESHOLD));
        if (rawRatio >= REVEAL_THRESHOLD) {
          triggerReveal();
        }
      }
    },
    [triggerReveal]
  );

  const emitSparkleAt = useCallback(
    (lx: number, ly: number, force = false) => {
      if (revealedRef.current) return;
      const dx = lx - lastSparklePosRef.current.x;
      const dy = ly - lastSparklePosRef.current.y;
      if (!force && dx * dx + dy * dy < 32 * 32) return;

      lastSparklePosRef.current = { x: lx, y: ly };
      const id = sparkleSeqRef.current++;
      const glyph = SPARKLE_GLYPHS[id % SPARKLE_GLYPHS.length];
      setSparkles((prev) => [...prev.slice(-13), { id, x: lx, y: ly, glyph }]);

      const now = Date.now();
      if (now - lastSoundAtRef.current >= 140) {
        lastSoundAtRef.current = now;
        soft();
        play('sparkle');
      }
    },
    [play]
  );

  const onUserTouchStart = useCallback(() => {
    userTouchedRef.current = true;
    isTouchingRef.current = true;
    stopWandHint();
  }, [stopWandHint]);

  const onUserTouchEnd = useCallback(() => {
    isTouchingRef.current = false;
    if (idleTimerRef.current != null) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    if (revealedRef.current || clearedCountRef.current / TOTAL_CELLS >= 0.15) return;

    idleTimerRef.current = setTimeout(() => {
      idleTimerRef.current = null;
      const { w, h } = sizeRef.current;
      if (isTouchingRef.current || revealedRef.current || w <= 10 || h <= 10) return;
      if (clearedCountRef.current / TOTAL_CELLS >= 0.15) return;

      const cx = w / 2;
      const cy = h / 2;
      const spanX = Math.min(38, Math.max(26, w * 0.044));
      const spanY = Math.min(14, Math.max(10, h * 0.028));
      wandX.value = cx;
      wandY.value = cy;
      wandTilt.value = 0;
      wandOpacity.value = withTiming(1, { duration: 260 });
      startIdleLoop(cx, cy, spanX, spanY);
    }, 3500);
  }, [startIdleLoop, wandOpacity, wandTilt, wandX, wandY]);

  useEffect(() => {
    if (stage !== 'play' || size.w <= 10 || size.h <= 10 || revealedRef.current || userTouchedRef.current) {
      return;
    }
    clearWandTimers();

    startTimerRef.current = setTimeout(() => {
      startTimerRef.current = null;
      const { w, h } = sizeRef.current;
      if (w <= 10 || h <= 10 || revealedRef.current || userTouchedRef.current || isTouchingRef.current) return;

      const cx = w / 2;
      const cy = h / 2;
      const spanX = Math.min(38, Math.max(26, w * 0.044));
      const spanY = Math.min(14, Math.max(10, h * 0.028));
      const x0 = cx;
      const y0 = cy - spanY;

      wandX.value = x0;
      wandY.value = y0;
      wandTilt.value = 0;
      wandOpacity.value = withTiming(1, { duration: 180 });

      const autoArr = [Math.round(x0), Math.round(y0)];
      autoStrokeRef.current = autoArr;
      strokesRef.current.push(autoArr);
      stampCoverageSegment(x0, y0, x0, y0);
      schedulePathSync();
      emitWandTrail(x0, y0);

      let prevX = x0;
      let prevY = y0;
      const sweepStart = Date.now();
      const sweepMs = 800;

      const sweepTick = () => {
        if (revealedRef.current || userTouchedRef.current || isTouchingRef.current || !autoStrokeRef.current) {
          wandRafRef.current = null;
          return;
        }
        const t = Math.min(1, (Date.now() - sweepStart) / sweepMs);
        const x = cx + Math.sin(t * Math.PI * 2) * spanX;
        const y = cy - spanY + 2 * spanY * t;

        wandX.value = x;
        wandY.value = y;
        wandTilt.value = Math.cos(t * Math.PI * 2) * 16;

        autoArr.push(Math.round(x), Math.round(y));
        schedulePathSync();
        stampCoverageSegment(prevX, prevY, x, y);
        emitWandTrail(x, y);
        prevX = x;
        prevY = y;

        if (t < 1) {
          wandRafRef.current = requestAnimationFrame(sweepTick);
        } else {
          autoStrokeRef.current = null;
          startIdleLoop(cx, cy, spanX, spanY, spanY);
        }
      };

      wandRafRef.current = requestAnimationFrame(sweepTick);
    }, 400);

    return () => {
      clearWandTimers();
    };
  }, [
    clearWandTimers,
    emitWandTrail,
    roundKey,
    schedulePathSync,
    size.h,
    size.w,
    stage,
    stampCoverageSegment,
    startIdleLoop,
    wandOpacity,
    wandTilt,
    wandX,
    wandY,
  ]);

  const helpersRef = useRef({
    schedulePathSync,
    stampCoverageSegment,
    emitSparkleAt,
    onUserTouchStart,
    onUserTouchEnd,
  });
  helpersRef.current = {
    schedulePathSync,
    stampCoverageSegment,
    emitSparkleAt,
    onUserTouchStart,
    onUserTouchEnd,
  };

  const panStateRef = useRef<{ sx: number; sy: number; lx: number; ly: number } | null>(null);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !revealedRef.current,
      onMoveShouldSetPanResponder: () => !revealedRef.current,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        if (revealedRef.current) return;
        helpersRef.current.onUserTouchStart();
        const ne = e.nativeEvent as { locationX?: number; locationY?: number; offsetX?: number; offsetY?: number };
        const lx = ne.locationX ?? ne.offsetX ?? 0;
        const ly = ne.locationY ?? ne.offsetY ?? 0;
        panStateRef.current = { sx: lx, sy: ly, lx, ly };

        const ptArr = [Math.round(lx), Math.round(ly)];
        activeStrokeRef.current = ptArr;
        strokesRef.current.push(ptArr);

        helpersRef.current.schedulePathSync();
        helpersRef.current.stampCoverageSegment(lx, ly, lx, ly);
        helpersRef.current.emitSparkleAt(lx, ly, true);
      },
      onPanResponderMove: (_e, gs) => {
        const ps = panStateRef.current;
        const st = activeStrokeRef.current;
        if (!ps || !st || revealedRef.current) return;

        const curLx = ps.sx + gs.dx;
        const curLy = ps.sy + gs.dy;
        const ddx = curLx - ps.lx;
        const ddy = curLy - ps.ly;
        if (ddx * ddx + ddy * ddy < 25) return;

        st.push(Math.round(curLx), Math.round(curLy));
        helpersRef.current.schedulePathSync();
        helpersRef.current.stampCoverageSegment(ps.lx, ps.ly, curLx, curLy);
        helpersRef.current.emitSparkleAt(curLx, curLy);
        ps.lx = curLx;
        ps.ly = curLy;
      },
      onPanResponderRelease: () => {
        panStateRef.current = null;
        activeStrokeRef.current = null;
        helpersRef.current.onUserTouchEnd();
      },
      onPanResponderTerminate: () => {
        panStateRef.current = null;
        activeStrokeRef.current = null;
        helpersRef.current.onUserTouchEnd();
      },
    })
  ).current;

  useEffect(
    () => () => {
      if (rafPathRef.current != null) cancelAnimationFrame(rafPathRef.current);
      if (fadeRafRef.current != null) cancelAnimationFrame(fadeRafRef.current);
      clearWandTimers();
    },
    [clearWandTimers]
  );

  const resetBoard = (nextIdx: number) => {
    clearWandTimers();
    if (fadeRafRef.current != null) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
    if (rafPathRef.current != null) {
      cancelAnimationFrame(rafPathRef.current);
      rafPathRef.current = null;
    }

    strokesRef.current = [];
    activeStrokeRef.current = null;
    autoStrokeRef.current = null;
    gridRef.current = new Uint8Array(TOTAL_CELLS);
    clearedCountRef.current = 0;
    revealedRef.current = false;
    userTouchedRef.current = false;
    isTouchingRef.current = false;
    ty.value = 0;
    sx.value = 1;
    sy.value = 1;
    rot.value = 0;
    wandOpacity.value = 0;

    setPresetIdx(nextIdx);
    setScratchPath(Skia.Path.Make());
    setProgress(0);
    setCloudAlpha(1);
    setRevealed(false);
    setSparkles([]);
    setWandTrails([]);
    setRoundKey((k) => k + 1);
  };

  const startNewSurprise = () => {
    const others = FREE_INDICES.filter((idx) => idx !== presetIdx);
    const nextIdx = others.length ? others[Math.floor(Math.random() * others.length)] : FREE_INDICES[0] ?? 0;
    resetBoard(nextIdx);
  };

  const openMysteryCard = (idx: number) => {
    tap();
    if (SURPRISE_PRESETS[idx]?.premium) {
      setShowPremium(true);
      return;
    }
    resetBoard(idx);
    setStage('play');
  };

  const compact = height < 520;
  const topBtn = compact ? 50 : 60;
  const actionH = compact ? 50 : 64;

  const onBack = () => {
    if (stage === 'play' && !isQuick) {
      setStage('select');
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  if (stage === 'select') {
    const availH = height - insets.top - insets.bottom - topBtn - (compact ? 36 : 56);
    const cardH = Math.max(120, Math.floor((availH - 22) / 2));
    const giftSize = compact ? 96 : Math.max(120, Math.min(180, Math.round(cardH * 0.72)));
    return (
      <FunBackground color="#D8C8FF">
        <AmbientSelectSparkles />
        <View
          style={[
            styles.root,
            {
              zIndex: 2,
              paddingTop: insets.top + (compact ? 6 : 10),
              paddingBottom: insets.bottom + (compact ? 8 : 14),
              paddingLeft: insets.left + 16,
              paddingRight: insets.right + 16,
            },
          ]}
        >
          <View style={styles.topBar}>
            <ToyButton
              color={COLORS.red}
              round
              height={topBtn}
              onPress={() => router.replace('/')}
              accessibilityLabel="Geri"
            >
              <Ionicons name="arrow-back" size={topBtn * 0.5} color="#fff" />
            </ToyButton>

            <View style={styles.titleBadge}>
              <Text style={{ fontSize: compact ? 22 : 26 }}>✨</Text>
              <Text style={[styles.titleText, { fontSize: compact ? 22 : 28 }]}>Sihirli Kazı-Kazan</Text>
            </View>

            <ToyButton color={COLORS.green} height={compact ? 46 : 52} depth={5} radius={26} onPress={() => setShowPremium(true)} accessibilityLabel="Kilidi Aç">
              <Text style={{ fontSize: 18 }}>👑</Text>
              <Text style={styles.unlockChipText}>Kilidi Aç</Text>
            </ToyButton>
          </View>

          <View style={styles.selectGrid}>
            {SURPRISE_PRESETS.map((item, idx) => (
              <GiftMysteryCard
                key={item.id}
                item={item}
                index={idx}
                cardH={cardH}
                giftSize={giftSize}
                compact={compact}
                onPress={() => openMysteryCard(idx)}
              />
            ))}
          </View>
        </View>

        <PremiumModal
          visible={showPremium}
          onClose={() => setShowPremium(false)}
          highlightTitle="Tüm Sihirli Kazı-Kazan Sürprizleri"
        />
      </FunBackground>
    );
  }

  return (
    <FunBackground color="#D8C8FF">
      <View
        style={[
          styles.root,
          {
            paddingTop: insets.top + (compact ? 6 : 10),
            paddingBottom: insets.bottom + (compact ? 8 : 14),
            paddingLeft: insets.left + 16,
            paddingRight: insets.right + 16,
          },
        ]}
      >
        <View style={styles.confettiLayer} pointerEvents="none">
          <Confetti seed={confettiSeed} count={72} />
        </View>

        {/* Üst Bar: Geri Dön + Sihirli İlerleme Çubuğu */}
        <View style={styles.topBar}>
          <ToyButton color={COLORS.red} round height={topBtn} onPress={onBack} accessibilityLabel="Geri">
            <Ionicons name="arrow-back" size={topBtn * 0.5} color="#fff" />
          </ToyButton>

          {revealed ? (
            <Animated.View entering={FadeIn.duration(260)} style={styles.titleBadge}>
              <Text style={{ fontSize: compact ? 22 : 26 }}>🎉</Text>
              <Text style={[styles.titleText, { fontSize: compact ? 22 : 28 }]}>{preset.title}!</Text>
              <Text style={{ fontSize: compact ? 22 : 26 }}>✨</Text>
            </Animated.View>
          ) : (
            <View style={styles.meterPill}>
              <Text style={{ fontSize: compact ? 20 : 24 }}>☁️✨</Text>
              <View style={[styles.meterTrack, { width: Math.min(260, Math.max(130, width * 0.25)) }]}>
                <View style={[styles.meterFill, { width: `${Math.max(4, Math.round(progress * 100))}%` }]} />
              </View>
            </View>
          )}

          <View style={{ width: topBtn }} pointerEvents="none" />
        </View>

        {/* Orta: Sihirli Bulut Kazı-Kazan Tuvali */}
        <Animated.View style={[styles.card, cardAnimStyle]}>
          <View
            style={styles.sheet}
            onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
          >
            <Canvas style={StyleSheet.absoluteFill}>
              {/* Alt Katman: Renkli Sürpriz Karakter */}
              <Fill color={preset.bg} />
              <Group transform={fitTransform}>
                {built.layers.map((l, i) => (
                  <Path key={l.id ?? `s${i}`} path={l.path} color={l.fill} />
                ))}
                {preset.rosyCheeks && (
                  <>
                    <SkiaCircle cx={230} cy={505} r={34} color="rgba(255,105,155,0.45)" />
                    <SkiaCircle cx={495} cy={505} r={34} color="rgba(255,105,155,0.45)" />
                  </>
                )}
                {built.lines.map((ln, i) => (
                  <Group key={`l${i}`} matrix={ln.matrix ?? undefined}>
                    <Path
                      path={ln.path}
                      style="stroke"
                      color={ln.stroke}
                      strokeWidth={ln.width}
                      strokeJoin={ln.join}
                      strokeCap={ln.cap}
                    />
                  </Group>
                ))}
              </Group>

              {/* Üst Katman: Pastel / Simli Bulut Örtüsü + Yumuşak dstOut Fırçası */}
              {cloudAlpha > 0.01 && cloudImg && (
                <Group layer={cloudLayerPaint}>
                  <SkiaImage image={cloudImg} x={0} y={0} width={size.w} height={size.h} fit="cover" />
                  <Path
                    path={scratchPath}
                    style="stroke"
                    strokeWidth={brushPx * 1.3}
                    strokeCap="round"
                    strokeJoin="round"
                    color="#000000"
                    opacity={0.65}
                    blendMode="dstOut"
                  >
                    <BlurMask blur={16} style="normal" />
                  </Path>
                  <Path
                    path={scratchPath}
                    style="stroke"
                    strokeWidth={brushPx}
                    strokeCap="round"
                    strokeJoin="round"
                    color="#000000"
                    blendMode="dstOut"
                  />
                </Group>
              )}
            </Canvas>

            {/* Dokunma / Sürükleme Katmanı */}
            {!revealed ? (
              <View
                style={[
                  StyleSheet.absoluteFill,
                  Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'pointer' } as object) : null,
                ]}
                {...pan.panHandlers}
              />
            ) : (
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={() => {
                  tap();
                  play('celebrate');
                  setConfettiSeed(Date.now());
                  runJoyJump();
                }}
                accessibilityRole="button"
                accessibilityLabel={preset.title}
              />
            )}

            {/* Parmak Ucu Parıltıları + Sihirli Değnek İpucu Katmanı */}
            <View style={[StyleSheet.absoluteFill, { zIndex: 30 }]} pointerEvents="none">
              {sparkles.map((sp) => (
                <SparklePop key={sp.id} item={sp} />
              ))}
              {wandTrails.map((tr) => (
                <WandTrailDot key={tr.id} item={tr} />
              ))}
              {!revealed && (
                <Animated.View style={[styles.wandAnchor, wandAnimStyle]} pointerEvents="none">
                  <View style={styles.wandTipOffset}>
                    <MagicWandSvg size={64} />
                  </View>
                </Animated.View>
              )}
            </View>
          </View>
        </Animated.View>

        {/* Alt Aksiyona Yer Aç: Keşif Sonrası 2 Büyük Buton */}
        {revealed && (
          <Animated.View entering={ZoomIn.springify()} style={styles.actions}>
            <ToyButton
              color={COLORS.purple}
              height={actionH}
              depth={7}
              radius={34}
              onPress={startNewSurprise}
              accessibilityLabel="Yeni Sürpriz"
            >
              <Text style={{ fontSize: compact ? 22 : 26 }}>🎁</Text>
              <Text style={[styles.btnLabel, { fontSize: compact ? 20 : 24 }]}>Yeni Sürpriz</Text>
            </ToyButton>

            <ToyButton
              color={COLORS.orange}
              height={actionH}
              depth={7}
              radius={34}
              onPress={() => router.replace({ pathname: '/paint/[id]', params: { id: preset.drawingId } })}
              accessibilityLabel="Bu Resmi Boya"
            >
              <Ionicons name="color-palette" size={compact ? 24 : 28} color="#fff" />
              <Text style={[styles.btnLabel, { fontSize: compact ? 20 : 24 }]}>Bu Resmi Boya</Text>
            </ToyButton>
          </Animated.View>
        )}
      </View>
    </FunBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: 10 },
  confettiLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 5,
    elevation: 5,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
    elevation: 20,
  },
  meterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.82)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 28,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: '#C4B5FD',
  },
  meterTrack: {
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EDE9FE',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#C4B5FD',
  },
  meterFill: {
    height: '100%',
    borderRadius: 8,
    backgroundColor: '#FFB800',
  },
  titleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 22,
    paddingVertical: 6,
    borderRadius: 30,
    borderWidth: 3,
    borderBottomWidth: 6,
    borderColor: '#FFD23F',
    zIndex: 20,
    elevation: 20,
  },
  titleText: {
    fontFamily: FONT.bold,
    color: COLORS.ink,
  },
  card: {
    flex: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 880,
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    padding: 10,
    borderWidth: 3,
    borderBottomWidth: 9,
    borderColor: '#C4B5FD',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    zIndex: 10,
    elevation: 10,
  },
  sheet: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#FFFDF7',
  },
  wandAnchor: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 0,
    height: 0,
  },
  wandTipOffset: {
    position: 'absolute',
    left: -14,
    top: -14,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
    flexWrap: 'wrap',
    zIndex: 20,
    elevation: 20,
  },
  btnLabel: {
    fontFamily: FONT.bold,
    color: '#FFFFFF',
  },
  unlockChipText: {
    fontFamily: FONT.bold,
    fontSize: 17,
    color: '#FFFFFF',
  },
  selectGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
    gap: 16,
    maxWidth: 920,
    alignSelf: 'center',
    width: '100%',
  },
  mysteryCell: {
    width: '30%',
    minWidth: 160,
  },
  mysteryCard: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 3.5,
    borderBottomWidth: 8,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1E1B4B',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
    overflow: 'hidden',
  },
  mysteryCardLocked: {
    borderColor: 'rgba(255, 255, 255, 0.86)',
  },
  giftBackGlow: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  giftCenterWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  centerLockOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLockBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.90)',
    borderWidth: 2.5,
    borderBottomWidth: 5,
    borderColor: '#3B2E5A',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  mysteryFreeBadge: {
    position: 'absolute',
    bottom: 8,
    backgroundColor: '#22C55E',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: '#FFFFFF',
  },
  mysteryBadgeCompact: {
    bottom: 5,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  mysteryFreeText: {
    fontFamily: FONT.bold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  mysteryLockedChip: {
    position: 'absolute',
    bottom: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#C4B5FD',
  },
  mysteryLockedText: {
    fontFamily: FONT.bold,
    fontSize: 12.5,
    color: '#4C1D95',
  },
});
