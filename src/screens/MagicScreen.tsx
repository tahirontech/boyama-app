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
import { PanResponder, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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

function buildCombinedScratchPath(strokes: number[][]): SkPath {
  const path = Skia.Path.Make();
  for (const p of strokes) {
    if (p.length < 2) continue;
    path.moveTo(p[0], p[1]);
    if (p.length < 4) {
      path.lineTo(p[0] + 0.1, p[1]);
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

const SPARKLE_GLYPHS = ['✨', '⭐', '🌟'];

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

  const strokesRef = useRef<number[][]>([]);
  const activeStrokeRef = useRef<number[] | null>(null);
  const gridRef = useRef<Uint8Array>(new Uint8Array(TOTAL_CELLS));
  const clearedCountRef = useRef(0);
  const revealedRef = useRef(false);
  const rafPathRef = useRef<number | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const lastSparklePosRef = useRef({ x: -999, y: -999 });
  const lastSoundAtRef = useRef(0);
  const sparkleSeqRef = useRef(1);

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

  const brushPx = Math.max(64, Math.round(Math.min(size.w, size.h) * 0.16));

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
  }, [play, runJoyJump]);

  const stampCoverageSegment = useCallback(
    (x0: number, y0: number, x1: number, y1: number) => {
      if (revealedRef.current) return;
      const { w, h } = sizeRef.current;
      if (w <= 1 || h <= 1) return;

      const curBrush = Math.max(64, Math.round(Math.min(w, h) * 0.16));
      const r = curBrush * 0.56;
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

  const helpersRef = useRef({
    schedulePathSync,
    stampCoverageSegment,
    emitSparkleAt,
  });
  helpersRef.current = {
    schedulePathSync,
    stampCoverageSegment,
    emitSparkleAt,
  };

  const panStateRef = useRef<{ sx: number; sy: number; lx: number; ly: number } | null>(null);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !revealedRef.current,
      onMoveShouldSetPanResponder: () => !revealedRef.current,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        if (revealedRef.current) return;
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
      },
      onPanResponderTerminate: () => {
        panStateRef.current = null;
        activeStrokeRef.current = null;
      },
    })
  ).current;

  useEffect(
    () => () => {
      if (rafPathRef.current != null) cancelAnimationFrame(rafPathRef.current);
      if (fadeRafRef.current != null) cancelAnimationFrame(fadeRafRef.current);
    },
    []
  );

  const resetBoard = (nextIdx: number) => {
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
    gridRef.current = new Uint8Array(TOTAL_CELLS);
    clearedCountRef.current = 0;
    revealedRef.current = false;
    ty.value = 0;
    sx.value = 1;
    sy.value = 1;
    rot.value = 0;

    setPresetIdx(nextIdx);
    setScratchPath(Skia.Path.Make());
    setProgress(0);
    setCloudAlpha(1);
    setRevealed(false);
    setSparkles([]);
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
    const cardH = Math.max(106, Math.floor((availH - 22) / 2));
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
          <View style={styles.topBar}>
            <ToyButton
              color={COLORS.red}
              round
              height={topBtn}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              accessibilityLabel="Geri"
            >
              <Ionicons name="arrow-back" size={topBtn * 0.5} color="#fff" />
            </ToyButton>

            <View style={styles.titleBadge}>
              <Text style={{ fontSize: compact ? 22 : 26 }}>✨</Text>
              <Text style={[styles.titleText, { fontSize: compact ? 22 : 28 }]}>Sihirli Kazı-Kazan</Text>
              <Text style={{ fontSize: compact ? 22 : 26 }}>☁️</Text>
            </View>

            <ToyButton color={COLORS.green} height={compact ? 46 : 52} depth={5} radius={26} onPress={() => setShowPremium(true)} accessibilityLabel="Kilidi Aç">
              <Text style={{ fontSize: 18 }}>👑</Text>
              <Text style={styles.unlockChipText}>Kilidi Aç</Text>
            </ToyButton>
          </View>

          <View style={styles.selectGrid}>
            {SURPRISE_PRESETS.map((item, idx) => (
              <Animated.View key={item.id} entering={FadeInUp.delay(idx * 65).springify()} style={[styles.mysteryCell, { height: cardH }]}>
                <Pressable
                  onPress={() => openMysteryCard(idx)}
                  style={[styles.mysteryCard, { backgroundColor: item.cardColor }]}
                  accessibilityRole="button"
                  accessibilityLabel={item.premium ? `${item.title} Kilitli` : `${item.title} Ücretsiz`}
                >
                  <Text style={{ fontSize: compact ? 40 : 54 }}>☁️</Text>
                  <View style={styles.mysteryQuestion}>
                    <Text style={[styles.mysteryQText, compact && { fontSize: 22 }]}>?</Text>
                  </View>
                  {item.premium ? (
                    <View style={styles.mysteryLockBadge}>
                      <Ionicons name="lock-closed" size={18} color="#fff" />
                    </View>
                  ) : (
                    <View style={styles.mysteryFreeBadge}>
                      <Text style={styles.mysteryFreeText}>Ücretsiz ✨</Text>
                    </View>
                  )}
                </Pressable>
              </Animated.View>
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
        {/* Üst Bar: Geri Dön + Sihirli İlerleme Çubuğu + Sürprizler */}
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

          <ToyButton
            color={COLORS.purple}
            height={compact ? 46 : 52}
            depth={5}
            radius={26}
            onPress={() => setStage('select')}
            accessibilityLabel="Sürprizler"
          >
            <Text style={{ fontSize: 18 }}>☁️</Text>
            <Text style={styles.unlockChipText}>Sürprizler</Text>
          </ToyButton>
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

            {/* Parmak Ucu Parıltıları */}
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              {sparkles.map((sp) => (
                <SparklePop key={sp.id} item={sp} />
              ))}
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

      <Confetti seed={confettiSeed} count={72} />
    </FunBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: 10 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    elevation: 7,
  },
  sheet: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#FFFDF7',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
    flexWrap: 'wrap',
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
    borderRadius: 28,
    borderWidth: 4,
    borderBottomWidth: 9,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  mysteryQuestion: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFB800',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ translateY: 16 }],
  },
  mysteryQText: {
    fontFamily: FONT.bold,
    fontSize: 22,
    color: '#3B2E5A',
  },
  mysteryFreeBadge: {
    position: 'absolute',
    bottom: 8,
    backgroundColor: '#2ECC71',
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  mysteryFreeText: {
    fontFamily: FONT.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  mysteryLockBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#3B2E5A',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
