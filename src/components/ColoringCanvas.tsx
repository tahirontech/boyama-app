import {
  BlurMask,
  Canvas,
  Fill,
  FillType,
  Group,
  Image as SkiaImage,
  ImageShader,
  LinearGradient,
  PaintStyle,
  Path,
  Skia,
  StrokeCap,
  StrokeJoin,
  useCanvasRef,
  vec,
  type SkImage,
  type SkPath,
} from '@shopify/react-native-skia';
import React, {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { PanResponder, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { Drawing, Matrix } from '../assets/drawings/types';
import { tap } from '../lib/feedback';
import { pointInPoly, StickerStamp, Stroke, StrokeTool } from '../lib/geometry';
import { getPattern } from '../lib/patterns';
import { getSticker } from '../lib/stickers';
import { getGradient } from '../theme';

export type CanvasMode = 'fill' | 'draw' | 'stamp' | 'erase';

/** size: göreli birim (1 birim = çizim boyutunun 1/700'ü). */
export interface BrushSpec {
  tool: Exclude<StrokeTool, 'eraser'>;
  color: string;
  size: number;
  gradientId?: string;
  patternId?: string;
}

export interface StickerSpec {
  stickerId: string;
  /** Göreli birim (1 birim = çizim boyutunun 1/700'ü) */
  size: number;
}

export interface CanvasHandle {
  /** Tuvalin PNG anlık görüntüsü (base64) */
  snapshot: () => string | null;
}

interface Props {
  drawing: Drawing;
  fills: Record<string, string>;
  strokes: Stroke[];
  stickers: StickerStamp[];
  mode: CanvasMode;
  brush: BrushSpec;
  sticker: StickerSpec;
  eraserRadius: number;
  onRegionPress: (regionId: string) => void;
  onStrokeCommit: (s: Stroke) => void;
  onStickersCommit: (batch: StickerStamp[]) => void;
  onBeginEraseStickers: () => void;
  onEraseStickers: (ids: number[]) => void;
}

// ---------- Skia yardımcıları ----------
export const BG_REGION_ID = '__bg__';
const CANVAS_PAD = 14;
const PATTERN_TILE_PX = 192;
const STICKER_TILE_PX = 256;
const POP_DURATION_MS = 250;

const patternTileCache = new Map<string, SkImage>();
const stickerImageCache = new Map<string, SkImage>();

const toMatrix = (m: Matrix) => Skia.Matrix([m[0], m[2], m[4], m[1], m[3], m[5], 0, 0, 1]);

/** Seçili desenin 100x100 vektör tanımını yüksek çözünürlüklü SkImage karosuna dönüştürüp önbelleğe alır. */
function getPatternTileImage(patternId?: string): SkImage | null {
  const pat = getPattern(patternId);
  const hit = patternTileCache.get(pat.id);
  if (hit) return hit;

  const surface = Skia.Surface.Make(PATTERN_TILE_PX, PATTERN_TILE_PX);
  if (!surface) return null;

  const canvas = surface.getCanvas();
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setStyle(PaintStyle.Fill);
  paint.setColor(Skia.Color(pat.bg));
  canvas.drawRect(Skia.XYWHRect(0, 0, PATTERN_TILE_PX, PATTERN_TILE_PX), paint);

  canvas.save();
  canvas.scale(PATTERN_TILE_PX / 100, PATTERN_TILE_PX / 100);
  for (const sh of pat.shapes) {
    const skPath = Skia.Path.MakeFromSVGString(sh.d);
    if (!skPath) continue;
    paint.setColor(Skia.Color(sh.fill));
    paint.setAlphaf(sh.opacity ?? 1);
    canvas.drawPath(skPath, paint);
  }
  canvas.restore();
  surface.flush();

  const img = surface.makeImageSnapshot();
  patternTileCache.set(pat.id, img);
  return img;
}

/** Seçili çıkartmanın 100x100 vektör tanımını gölgeli + beyaz kesim kenarlı yüksek çözünürlüklü SkImage olarak üretir. */
function getStickerImage(stickerId?: string): SkImage | null {
  const st = getSticker(stickerId);
  const hit = stickerImageCache.get(st.id);
  if (hit) return hit;

  const surface = Skia.Surface.Make(STICKER_TILE_PX, STICKER_TILE_PX);
  if (!surface) return null;

  const canvas = surface.getCanvas();
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setStrokeCap(StrokeCap.Round);
  paint.setStrokeJoin(StrokeJoin.Round);

  const parsed = st.shapes
    .map((sh) => ({ sh, path: Skia.Path.MakeFromSVGString(sh.d) }))
    .filter((x): x is { sh: (typeof st.shapes)[number]; path: SkPath } => Boolean(x.path));

  canvas.save();
  canvas.scale(STICKER_TILE_PX / 100, STICKER_TILE_PX / 100);

  // 1. Katman: Alt 3D çıkartma gölgesi
  canvas.save();
  canvas.translate(0, 3.2);
  paint.setColor(Skia.Color('rgba(59, 46, 90, 0.24)'));
  for (const { sh, path } of parsed) {
    if (sh.detail) continue;
    if (sh.fill) {
      paint.setStyle(PaintStyle.Fill);
      canvas.drawPath(path, paint);
    }
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth((sh.strokeWidth ?? 0) + 10.5);
    canvas.drawPath(path, paint);
  }
  canvas.restore();

  // 2. Katman: Kalın beyaz vinil çıkartma dış kenarlığı
  paint.setColor(Skia.Color('#FFFFFF'));
  for (const { sh, path } of parsed) {
    if (sh.detail) continue;
    if (sh.fill) {
      paint.setStyle(PaintStyle.Fill);
      canvas.drawPath(path, paint);
    }
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth((sh.strokeWidth ?? 0) + 9.5);
    canvas.drawPath(path, paint);
  }

  // 3. Katman: Canlı renkli çıkartma illüstrasyonu
  for (const { sh, path } of parsed) {
    if (sh.fill) {
      paint.setStyle(PaintStyle.Fill);
      paint.setColor(Skia.Color(sh.fill));
      paint.setAlphaf(sh.opacity ?? 1);
      canvas.drawPath(path, paint);
    }
    if (sh.stroke) {
      paint.setStyle(PaintStyle.Stroke);
      paint.setStrokeWidth(sh.strokeWidth ?? 2);
      paint.setColor(Skia.Color(sh.stroke));
      paint.setAlphaf(sh.opacity ?? 1);
      canvas.drawPath(path, paint);
    }
  }

  canvas.restore();
  surface.flush();

  const img = surface.makeImageSnapshot();
  stickerImageCache.set(st.id, img);
  return img;
}

function computeFit(w: number, h: number, vx: number, vy: number, vw: number, vh: number) {
  const aw = Math.max(1, w - CANVAS_PAD * 2);
  const ah = Math.max(1, h - CANVAS_PAD * 2);
  const s = Math.min(aw / vw, ah / vh);
  const ox = CANVAS_PAD + (aw - vw * s) / 2;
  const oy = CANVAS_PAD + (ah - vh * s) / 2;
  return { s, ox, oy };
}

/** Quadratic Bezier ile pürüzsüzleştirilmiş SkPath. */
function buildStrokePath(p: number[]): SkPath {
  const path = Skia.Path.Make();
  path.moveTo(p[0], p[1]);
  if (p.length < 4) {
    path.lineTo(p[0] + 0.01, p[1]);
    return path;
  }
  for (let i = 2; i < p.length - 2; i += 2) {
    path.quadTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
  }
  path.lineTo(p[p.length - 2], p[p.length - 1]);
  return path;
}

function buildRegionPath(l: { d: string; transform?: Matrix; fillRule?: 'evenodd' }): SkPath {
  const path = Skia.Path.MakeFromSVGString(l.d) ?? Skia.Path.Make();
  if (l.transform) path.transform(toMatrix(l.transform));
  if (l.fillRule === 'evenodd') path.setFillType(FillType.EvenOdd);
  return path;
}

function popEaseOutBack(t: number): number {
  const c1 = 2.6;
  const c3 = c1 + 1;
  const u = t - 1;
  return Math.max(0.08, 1 + c3 * u * u * u + c1 * u * u);
}

// ---------- Darbe görünümleri ----------
const StrokeView = memo(function StrokeView({ s, unit }: { s: Stroke; unit: number }) {
  const path = useMemo(() => buildStrokePath(s.pts), [s.pts]);

  if (s.tool === 'eraser') {
    return (
      <Path
        path={path}
        style="stroke"
        strokeWidth={s.width}
        strokeCap="round"
        strokeJoin="round"
        color="#000000"
        blendMode="dstOut"
      />
    );
  }

  if (s.tool === 'marker') {
    return (
      <Path
        path={path}
        style="stroke"
        strokeWidth={s.width}
        strokeCap="round"
        strokeJoin="round"
        color={s.color}
        opacity={0.84}
        blendMode="multiply"
      />
    );
  }

  if (s.tool === 'gradient') {
    const grad = getGradient(s.gradientId);
    const x0 = s.pts[0] ?? 0;
    const y0 = s.pts[1] ?? 0;
    const gStart = vec(x0, y0);
    const gEnd = vec(x0 + 155 * unit, y0 + 120 * unit);
    return (
      <Group>
        <Path
          path={path}
          style="stroke"
          strokeWidth={s.width * 1.14}
          strokeCap="round"
          strokeJoin="round"
          opacity={0.5}
        >
          <BlurMask blur={Math.max(1.1, s.width * 0.15)} style="normal" />
          <LinearGradient start={gStart} end={gEnd} colors={grad.colors} mode="mirror" />
        </Path>
        <Path
          path={path}
          style="stroke"
          strokeWidth={s.width * 0.94}
          strokeCap="round"
          strokeJoin="round"
          opacity={0.97}
        >
          <LinearGradient start={gStart} end={gEnd} colors={grad.colors} mode="mirror" />
        </Path>
        <Path
          path={path}
          style="stroke"
          strokeWidth={Math.max(1.2, s.width * 0.2)}
          strokeCap="round"
          strokeJoin="round"
          color="#FFFFFF"
          opacity={0.18}
        >
          <BlurMask blur={Math.max(0.8, s.width * 0.08)} style="normal" />
        </Path>
      </Group>
    );
  }

  // Desen Fırçası (Pattern Brush)
  const pat = getPattern(s.patternId);
  const tileImg = getPatternTileImage(pat.id);
  const tileSize = Math.max(14, pat.tileUnits * unit);
  if (!tileImg) {
    return (
      <Path
        path={path}
        style="stroke"
        strokeWidth={s.width}
        strokeCap="round"
        strokeJoin="round"
        color={pat.bg}
      />
    );
  }
  return (
    <Path path={path} style="stroke" strokeWidth={s.width} strokeCap="round" strokeJoin="round">
      <ImageShader
        image={tileImg}
        tx="repeat"
        ty="repeat"
        fm="linear"
        fit="fill"
        x={0}
        y={0}
        width={tileSize}
        height={tileSize}
      />
    </Path>
  );
});

const StickerView = memo(function StickerView({
  item,
  popScale,
}: {
  item: StickerStamp;
  popScale: number;
}) {
  const img = getStickerImage(item.stickerId);
  if (!img) return null;
  const half = item.size / 2;
  return (
    <Group
      transform={[
        { translateX: item.x },
        { translateY: item.y },
        { rotate: item.angle },
        { scale: popScale },
      ]}
    >
      <SkiaImage image={img} x={-half} y={-half} width={item.size} height={item.size} fit="contain" />
    </Group>
  );
});

interface RegionItem {
  id: string;
  path: SkPath;
}

/** Karakterin dışındaki arka plan darbe katmanı (karakterin iç dolgularının ve siyah çizgilerin ALTINDA çizilir). */
const BackgroundStrokeLayer = memo(function BackgroundStrokeLayer({
  strokes,
  live,
  unit,
}: {
  strokes: Stroke[] | undefined;
  live: Stroke | null;
  unit: number;
}) {
  const hasStrokes = Boolean((strokes && strokes.length) || live);
  if (!hasStrokes) return null;
  return (
    <Group layer>
      {strokes?.map((s) => <StrokeView key={s.id} s={s} unit={unit} />)}
      {live && <StrokeView s={live} unit={unit} />}
    </Group>
  );
});

/** Bir boyanabilir bölge: zemin dolgusu + o bölgeye clip'lenmiş (ve silgiyle silinebilen) darbe katmanı. */
const RegionLayer = memo(function RegionLayer({
  item,
  fill,
  strokes,
  live,
  unit,
}: {
  item: RegionItem;
  fill: string;
  strokes: Stroke[] | undefined;
  live: Stroke | null;
  unit: number;
}) {
  const hasStrokes = Boolean((strokes && strokes.length) || live);
  return (
    <>
      <Path path={item.path} color={fill} />
      {hasStrokes && (
        <Group clip={item.path} layer>
          {strokes?.map((s) => <StrokeView key={s.id} s={s} unit={unit} />)}
          {live && <StrokeView s={live} unit={unit} />}
        </Group>
      )}
    </>
  );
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

let itemSeq = 1;
const round = (n: number) => Math.round(n * 10) / 10;

/** Skia GPU tuvali: Tıkla-Boya + Keçeli + Canlı Gradyan + Desen Fırçası + Çıkartma/Damga Makinesi + Silgi. */
export const ColoringCanvas = forwardRef<CanvasHandle, Props>(function ColoringCanvas(props, ref) {
  const { drawing, fills, strokes, stickers, mode } = props;
  const canvasRef = useCanvasRef();
  const [size, setSize] = useState({ w: 1, h: 1 });
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const [burst, setBurst] = useState<{ x: number; y: number; k: number } | null>(null);
  const [live, setLive] = useState<Stroke | null>(null);
  const [liveStamps, setLiveStamps] = useState<StickerStamp[]>([]);
  const [animNow, setAnimNow] = useState(0);

  const rafRef = useRef<number | null>(null);
  const popRafRef = useRef<number | null>(null);
  const birthMapRef = useRef<Map<number, number>>(new Map());
  const pendingLive = useRef<Stroke | null>(null);
  const pop = useSharedValue(1);

  // Kaydedilmiş boyamalar yüklendiğinde yeni darbe/çıkartmaların ID'lerinin çakışmamasını sağla
  useEffect(() => {
    let maxId = 0;
    for (const s of strokes) if (s.id > maxId) maxId = s.id;
    for (const st of stickers) if (st.id > maxId) maxId = st.id;
    if (maxId >= itemSeq) itemSeq = maxId + 1;
  }, [strokes, stickers]);

  const startPopLoop = useCallback(() => {
    if (popRafRef.current != null) return;
    const tick = () => {
      const now = Date.now();
      let active = false;
      birthMapRef.current.forEach((born, id) => {
        if (now - born < POP_DURATION_MS) active = true;
        else birthMapRef.current.delete(id);
      });
      setAnimNow(now);
      if (active) {
        popRafRef.current = requestAnimationFrame(tick);
      } else {
        popRafRef.current = null;
      }
    };
    popRafRef.current = requestAnimationFrame(tick);
  }, []);

  const scheduleLive = useCallback((next: Stroke | null) => {
    pendingLive.current = next;
    if (next === null) {
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setLive(null);
      return;
    }
    if (rafRef.current == null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        setLive(pendingLive.current);
      });
    }
  }, []);

  useImperativeHandle(ref, () => ({
    snapshot: () => {
      const img = canvasRef.current?.makeImageSnapshot();
      return img ? img.encodeToBase64() : null;
    },
  }));

  const [vx, vy, vw, vh] = useMemo(() => drawing.viewBox.split(/[\s,]+/).map(Number), [drawing.viewBox]);
  const unit = Math.max(vw, vh) / 700;

  const built = useMemo(() => {
    const order: ({ kind: 'region'; item: RegionItem } | { kind: 'solid'; path: SkPath; fill: string })[] = [];
    for (const l of drawing.layers) {
      const path = buildRegionPath(l);
      if (l.kind === 'region') {
        order.push({ kind: 'region', item: { id: l.id, path } });
      } else {
        order.push({ kind: 'solid', path, fill: l.fill });
      }
    }
    const lines = drawing.lines.map((ln) => ({
      path: Skia.Path.MakeFromSVGString(ln.d) ?? Skia.Path.Make(),
      matrix: ln.transform ? toMatrix(ln.transform) : null,
      stroke: ln.stroke,
      width: ln.strokeWidth ?? 1,
      join: ln.linejoin ?? 'round',
      cap: ln.linecap ?? 'round',
    }));
    return { order, lines };
  }, [drawing]);

  const byRegion = useMemo(() => {
    const m: Record<string, Stroke[]> = {};
    for (const s of strokes) (m[s.regionId] ??= []).push(s);
    return m;
  }, [strokes]);

  const fitInfo = computeFit(size.w, size.h, vx, vy, vw, vh);
  const fitTransform = [
    { translateX: fitInfo.ox - vx * fitInfo.s },
    { translateY: fitInfo.oy - vy * fitInfo.s },
    { scale: fitInfo.s },
  ];
  const sheetClip = useMemo(() => Skia.XYWHRect(0, 0, size.w, size.h), [size.w, size.h]);

  const cfg = useRef({ ...props, vx, vy, vw, vh, unit, byRegion });
  cfg.current = { ...props, vx, vy, vw, vh, unit, byRegion };

  const g = useRef<{
    sx: number;
    sy: number;
    lastStampLx: number;
    lastStampLy: number;
    region: string | null;
    pts: number[];
    stamps: StickerStamp[];
    erasedStickers: Set<number>;
    eraseStickerHistoryPushed: boolean;
    moved: boolean;
  } | null>(null);

  const toVB = (lx: number, ly: number): [number, number] => {
    const c = cfg.current;
    const { w, h } = sizeRef.current;
    const f = computeFit(w, h, c.vx, c.vy, c.vw, c.vh);
    return [(lx - f.ox) / f.s + c.vx, (ly - f.oy) / f.s + c.vy];
  };

  /** Çıkartmanın tuval (beyaz kağıt) sınırları dışına taşmaması için ekran koordinatını güvenli aralığa sıkıştırır. */
  const clampScreenForSticker = (lx: number, ly: number, stampScreenPx: number): [number, number] => {
    const { w, h } = sizeRef.current;
    const pad = Math.min(Math.min(w, h) * 0.45, Math.max(12, stampScreenPx * 0.46));
    return [
      Math.max(pad, Math.min(w - pad, lx)),
      Math.max(pad, Math.min(h - pad, ly)),
    ];
  };

  const hit = (x: number, y: number): string | null => {
    const layers = cfg.current.drawing.layers;
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i];
      if (pointInPoly(l.poly, x, y)) {
        // Kilitli siyah detaylara / göz parlamalarına dokunulduğunda null dön (arka plan yanlışlıkla boyanmasın)
        return l.kind === 'region' ? l.id : null;
      }
    }
    // Karakterin hiçbir katmanına değmiyorsa arka plan bölgesidir
    return BG_REGION_ID;
  };

  const regionHasDrawableStrokes = (rid: string) => {
    const list = cfg.current.byRegion[rid];
    return Boolean(list && list.some((st) => st.tool !== 'eraser'));
  };

  const hitStrokeInRegion = (rid: string, x: number, y: number, r: number) => {
    const list = cfg.current.byRegion[rid];
    if (!list) return false;
    for (const st of list) {
      if (st.tool === 'eraser') continue;
      const rr = (r + st.width / 2) ** 2;
      for (let i = 0; i < st.pts.length; i += 2) {
        const dx = st.pts[i] - x, dy = st.pts[i + 1] - y;
        if (dx * dx + dy * dy <= rr) return true;
      }
    }
    return false;
  };

  const eraseStickersAt = (x: number, y: number) => {
    const s = g.current;
    if (!s) return false;
    const c = cfg.current;
    const er = c.eraserRadius * c.unit;
    const hits: number[] = [];
    for (let i = c.stickers.length - 1; i >= 0; i--) {
      const st = c.stickers[i];
      if (s.erasedStickers.has(st.id)) continue;
      const rr = (st.size * 0.38 + er * 0.6) ** 2;
      const dx = st.x - x;
      const dy = st.y - y;
      if (dx * dx + dy * dy <= rr) {
        hits.push(st.id);
      }
    }
    if (hits.length) {
      if (!s.eraseStickerHistoryPushed) {
        s.eraseStickerHistoryPushed = true;
        c.onBeginEraseStickers();
      }
      hits.forEach((id) => s.erasedStickers.add(id));
      c.onEraseStickers(hits);
      tap();
      return true;
    }
    return false;
  };

  const createStampAtScreen = (lx: number, ly: number): StickerStamp => {
    const c = cfg.current;
    const { w, h } = sizeRef.current;
    const f = computeFit(w, h, c.vx, c.vy, c.vw, c.vh);
    const stampVB = c.sticker.size * c.unit;
    const [clx, cly] = clampScreenForSticker(lx, ly, stampVB * f.s);
    const [vxPt, vyPt] = toVB(clx, cly);
    // -15° ile +15° arası hafif rastgele eğim
    const deg = Math.random() * 30 - 15;
    const id = Date.now() * 100 + (itemSeq++ % 100);
    birthMapRef.current.set(id, Date.now());
    return {
      id,
      stickerId: c.sticker.stickerId,
      x: round(vxPt),
      y: round(vyPt),
      size: round(stampVB),
      angle: round(((deg * Math.PI) / 180) * 100) / 100,
    };
  };

  const makeLive = (s: NonNullable<typeof g.current>): Stroke => {
    const c = cfg.current;
    if (c.mode === 'erase') {
      return {
        id: -1,
        regionId: s.region!,
        tool: 'eraser',
        color: '#FFFFFF',
        width: c.eraserRadius * 2 * c.unit,
        pts: s.pts.slice(),
      };
    }
    return {
      id: -1,
      regionId: s.region!,
      tool: c.brush.tool,
      color: c.brush.color,
      gradientId: c.brush.tool === 'gradient' ? c.brush.gradientId : undefined,
      patternId: c.brush.tool === 'pattern' ? c.brush.patternId : undefined,
      width: c.brush.size * c.unit,
      pts: s.pts.slice(),
    };
  };

  const finish = () => {
    const s = g.current;
    g.current = null;
    if (!s) return;
    const c = cfg.current;
    if (c.mode === 'stamp') {
      if (s.stamps.length) {
        c.onStickersCommit(s.stamps);
      }
      setLiveStamps([]);
      return;
    }
    if (c.mode === 'draw' && s.region) {
      const base = makeLive(s);
      const pts = s.pts.length < 4 ? [s.pts[0], s.pts[1], s.pts[0] + 0.01, s.pts[1]] : s.pts;
      c.onStrokeCommit({ ...base, id: Date.now() * 100 + (itemSeq++ % 100), pts });
    } else if (c.mode === 'erase' && s.region && s.erasedStickers.size === 0) {
      const hasStrokes = regionHasDrawableStrokes(s.region);
      const hitStroke = hasStrokes && hitStrokeInRegion(s.region, s.pts[0], s.pts[1], c.eraserRadius * c.unit);
      if (!s.moved && !hitStroke) {
        c.onRegionPress(s.region);
      } else if (hasStrokes) {
        const base = makeLive(s);
        const pts = s.pts.length < 4 ? [s.pts[0], s.pts[1], s.pts[0] + 0.01, s.pts[1]] : s.pts;
        c.onStrokeCommit({ ...base, id: Date.now() * 100 + (itemSeq++ % 100), pts });
      } else {
        c.onRegionPress(s.region);
      }
    }
    scheduleLive(null);
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const c = cfg.current;
        const ne = e.nativeEvent as { locationX?: number; locationY?: number; offsetX?: number; offsetY?: number };
        const lx = ne.locationX ?? ne.offsetX ?? 0;
        const ly = ne.locationY ?? ne.offsetY ?? 0;
        const [x, y] = toVB(lx, ly);
        const region = hit(x, y);
        g.current = {
          sx: lx,
          sy: ly,
          lastStampLx: lx,
          lastStampLy: ly,
          region,
          pts: [round(x), round(y)],
          stamps: [],
          erasedStickers: new Set(),
          eraseStickerHistoryPushed: false,
          moved: false,
        };

        if (c.mode === 'stamp') {
          getStickerImage(c.sticker.stickerId);
          const first = createStampAtScreen(lx, ly);
          g.current.stamps = [first];
          setLiveStamps([first]);
          startPopLoop();
          tap();
          return;
        }

        if (c.mode === 'fill') {
          if (region) {
            c.onRegionPress(region);
            pop.value = withSequence(withTiming(1.015, { duration: 70 }), withSpring(1, { damping: 8, stiffness: 300 }));
            setBurst((b) => ({ x: lx, y: ly, k: (b?.k ?? 0) + 1 }));
          }
        } else if (c.mode === 'draw' && region) {
          if (c.brush.tool === 'pattern') {
            getPatternTileImage(c.brush.patternId);
          }
          scheduleLive(makeLive(g.current));
        } else if (c.mode === 'erase') {
          const hitSt = eraseStickersAt(x, y);
          if (!hitSt && region && regionHasDrawableStrokes(region)) {
            scheduleLive(makeLive(g.current));
          }
        }
      },
      onPanResponderMove: (_e, gs) => {
        const s = g.current;
        if (!s) return;
        const c = cfg.current;
        if (Math.abs(gs.dx) + Math.abs(gs.dy) > 5) s.moved = true;
        const curLx = s.sx + gs.dx;
        const curLy = s.sy + gs.dy;

        if (c.mode === 'stamp') {
          const { w, h } = sizeRef.current;
          const f = computeFit(w, h, c.vx, c.vy, c.vw, c.vh);
          const stampScreenPx = c.sticker.size * c.unit * f.s;
          // Üst üste binip çamur olmaması için en az 52px (büyük çıkartmalarda boyutla orantılı) mesafe eşiği
          const stepPx = Math.max(52, stampScreenPx * 0.88);
          let dx = curLx - s.lastStampLx;
          let dy = curLy - s.lastStampLy;
          let dist = Math.hypot(dx, dy);
          if (dist < stepPx) return;

          let added = false;
          while (dist >= stepPx) {
            const ux = dx / dist;
            const uy = dy / dist;
            s.lastStampLx += ux * stepPx;
            s.lastStampLy += uy * stepPx;
            s.stamps.push(createStampAtScreen(s.lastStampLx, s.lastStampLy));
            added = true;
            dx = curLx - s.lastStampLx;
            dy = curLy - s.lastStampLy;
            dist = Math.hypot(dx, dy);
          }
          if (added) {
            setLiveStamps(s.stamps.slice());
            startPopLoop();
            tap();
          }
          return;
        }

        const [x, y] = toVB(curLx, curLy);
        if (c.mode === 'erase') {
          eraseStickersAt(x, y);
        }
        if ((c.mode === 'draw' || c.mode === 'erase') && s.region) {
          if (c.mode === 'erase' && !regionHasDrawableStrokes(s.region)) return;
          const n = s.pts.length;
          const refSize = c.mode === 'erase' ? c.eraserRadius : c.brush.size;
          const minD = Math.max(1.0, refSize * c.unit * 0.14);
          const ddx = x - s.pts[n - 2];
          const ddy = y - s.pts[n - 1];
          if (ddx * ddx + ddy * ddy < minD * minD) return;
          s.pts.push(round(x), round(y));
          scheduleLive(makeLive(s));
        }
      },
      onPanResponderRelease: () => finish(),
      onPanResponderTerminate: () => finish(),
    })
  ).current;

  useEffect(
    () => () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      if (popRafRef.current != null) cancelAnimationFrame(popRafRef.current);
    },
    []
  );

  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const onLayout = useCallback((e: { nativeEvent: { layout: { width: number; height: number } } }) => {
    setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  }, []);

  const getPopScale = (id: number) => {
    const born = birthMapRef.current.get(id);
    if (born == null) return 1;
    const elapsed = (animNow || Date.now()) - born;
    if (elapsed >= POP_DURATION_MS) return 1;
    return popEaseOutBack(Math.max(0, elapsed / POP_DURATION_MS));
  };

  const webCursor = mode === 'fill' || mode === 'stamp' ? 'pointer' : 'crosshair';

  return (
    <Animated.View style={[styles.paper, popStyle]}>
      <View style={styles.sheet} onLayout={onLayout}>
        <Canvas ref={canvasRef} style={StyleSheet.absoluteFill}>
          <Fill color={fills[BG_REGION_ID] ?? '#FFFFFF'} />
          <Group clip={sheetClip}>
            <Group transform={fitTransform}>
              {/* Arka plan fırça/kalem/desen katmanı: karakter dolgularının ve konturların ALTINDA */}
              <BackgroundStrokeLayer
                strokes={byRegion[BG_REGION_ID]}
                live={live && live.regionId === BG_REGION_ID ? live : null}
                unit={unit}
              />
              {built.order.map((o, i) =>
                o.kind === 'region' ? (
                  <RegionLayer
                    key={o.item.id}
                    item={o.item}
                    fill={fills[o.item.id] ?? '#FFFFFF'}
                    strokes={byRegion[o.item.id]}
                    live={live && live.regionId === o.item.id ? live : null}
                    unit={unit}
                  />
                ) : (
                  <Path key={`s${i}`} path={o.path} color={o.fill} />
                )
              )}
              {/* Siyah ana konturlar */}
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
              {/* Çıkartmalar: boyamaların üzerinde net ve canlı, tuval sınırları içinde */}
              {stickers.map((st) => (
                <StickerView key={st.id} item={st} popScale={getPopScale(st.id)} />
              ))}
              {liveStamps.map((st) => (
                <StickerView key={st.id} item={st} popScale={getPopScale(st.id)} />
              ))}
            </Group>
          </Group>
        </Canvas>
        <View
          style={[
            StyleSheet.absoluteFill,
            Platform.OS === 'web' ? ({ touchAction: 'none', cursor: webCursor } as object) : null,
          ]}
          {...pan.panHandlers}
        />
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
  sheet: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 18, overflow: 'hidden' },
});
