import React, { forwardRef, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';
import ViewShot from 'react-native-view-shot';
import type { Drawing, Matrix } from '../assets/drawings/types';
import { pointInPoly, Stroke, strokePath } from '../lib/geometry';
import { matrixStr } from './DrawingPreview';

export type CanvasMode = 'fill' | 'draw' | 'erase';

/** Kalınlıklar "göreli birim" cinsindendir (1 birim = görünüm boyutunun 1/700'ü). */
export interface BrushSpec {
  color: string;
  width: number;
  opacity: number;
}

interface Props {
  drawing: Drawing;
  fills: Record<string, string>;
  strokes: Stroke[];
  mode: CanvasMode;
  brush: BrushSpec;
  eraserRadius: number;
  onRegionPress: (regionId: string) => void;
  onStrokeCommit: (s: Stroke) => void;
  onBeginErase: () => void;
  onEraseStrokes: (ids: number[]) => void;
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

const StrokePaths = memo(function StrokePaths({ strokes }: { strokes: Stroke[] }) {
  return (
    <>
      {strokes.map((s) => (
        <Path
          key={s.id}
          d={strokePath(s.pts)}
          fill="none"
          stroke={s.color}
          strokeOpacity={s.opacity}
          strokeWidth={s.width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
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

let strokeSeq = 1;

/** Tuval: Tıkla-Boya + çizim (clip'li) + silgi. Siyah çizgiler/gözler her zaman üstte ve kilitli. */
export const ColoringCanvas = forwardRef<ViewShot, Props>(function ColoringCanvas(props, ref) {
  const { drawing, fills, strokes, mode, onRegionPress } = props;
  const box = useRef<View>(null);
  const last = useRef({ x: 0, y: 0 });
  const [burst, setBurst] = useState<{ x: number; y: number; k: number } | null>(null);
  const [live, setLive] = useState<Stroke | null>(null);
  const pop = useSharedValue(1);

  const [vx, vy, vw, vh] = useMemo(() => drawing.viewBox.split(/[\s,]+/).map(Number), [drawing.viewBox]);
  const unit = Math.max(vw, vh) / 700;

  // PanResponder tek sefer kurulur; güncel değerleri ref'ten okur.
  const cfg = useRef({ ...props, vx, vy, vw, vh, unit });
  cfg.current = { ...props, vx, vy, vw, vh, unit };
  const size = useRef({ w: 1, h: 1 });
  const g = useRef<{
    sx: number;
    sy: number;
    region: string | null;
    pts: number[];
    erased: Set<number>;
    pushed: boolean;
    moved: boolean;
    tapRegion: string | null;
  } | null>(null);

  const toVB = (lx: number, ly: number): [number, number] => {
    const c = cfg.current;
    const { w, h } = size.current;
    const s = Math.min(w / c.vw, h / c.vh);
    return [(lx - (w - c.vw * s) / 2) / s + c.vx, (ly - (h - c.vh * s) / 2) / s + c.vy];
  };
  const hit = (x: number, y: number) => {
    const layers = cfg.current.drawing.layers;
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i];
      if (pointInPoly(l.poly, x, y)) return l.kind === 'region' ? l.id : null;
    }
    return null;
  };
  const round = (n: number) => Math.round(n * 10) / 10;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const c = cfg.current;
        const [x, y] = toVB(e.nativeEvent.locationX, e.nativeEvent.locationY);
        const region = hit(x, y);
        g.current = {
          sx: e.nativeEvent.locationX,
          sy: e.nativeEvent.locationY,
          region: c.mode === 'draw' ? region : null,
          tapRegion: c.mode === 'erase' ? region : null,
          pts: [round(x), round(y)],
          erased: new Set(),
          pushed: false,
          moved: false,
        };
        if (c.mode === 'draw' && region) {
          setLive({ id: -1, regionId: region, color: c.brush.color, width: c.brush.width * c.unit, opacity: c.brush.opacity, pts: g.current.pts.slice() });
        } else if (c.mode === 'erase') {
          eraseAt(x, y);
        }
      },
      onPanResponderMove: (_e, gs) => {
        const s = g.current;
        if (!s) return;
        const c = cfg.current;
        if (Math.abs(gs.dx) + Math.abs(gs.dy) > 6) s.moved = true;
        const [x, y] = toVB(s.sx + gs.dx, s.sy + gs.dy);
        if (c.mode === 'draw' && s.region) {
          const n = s.pts.length;
          const minD = Math.max(1.2, c.brush.width * c.unit * 0.18);
          const dx = x - s.pts[n - 2], dy = y - s.pts[n - 1];
          if (dx * dx + dy * dy < minD * minD) return;
          s.pts.push(round(x), round(y));
          const regionId = s.region;
          setLive({ id: -1, regionId, color: c.brush.color, width: c.brush.width * c.unit, opacity: c.brush.opacity, pts: s.pts.slice() });
        } else if (c.mode === 'erase') {
          eraseAt(x, y);
        }
      },
      onPanResponderRelease: () => finish(),
      onPanResponderTerminate: () => finish(),
    })
  ).current;

  function eraseAt(x: number, y: number) {
    const s = g.current;
    if (!s) return;
    const c = cfg.current;
    const r = c.eraserRadius * c.unit;
    const ids: number[] = [];
    for (const st of c.strokes) {
      if (s.erased.has(st.id)) continue;
      const rr = (r + st.width / 2) ** 2;
      for (let i = 0; i < st.pts.length; i += 2) {
        const dx = st.pts[i] - x, dy = st.pts[i + 1] - y;
        if (dx * dx + dy * dy <= rr) {
          ids.push(st.id);
          break;
        }
      }
    }
    if (ids.length) {
      if (!s.pushed) {
        s.pushed = true;
        c.onBeginErase();
      }
      ids.forEach((i) => s.erased.add(i));
      c.onEraseStrokes(ids);
    }
  }

  function finish() {
    const s = g.current;
    g.current = null;
    if (!s) return;
    const c = cfg.current;
    if (c.mode === 'draw' && s.region) {
      const pts = s.pts.length < 4 ? [s.pts[0], s.pts[1], s.pts[0] + 0.01, s.pts[1]] : s.pts;
      c.onStrokeCommit({
        id: Date.now() * 100 + (strokeSeq++ % 100),
        regionId: s.region,
        color: c.brush.color,
        width: c.brush.width * c.unit,
        opacity: c.brush.opacity,
        pts,
      });
    } else if (c.mode === 'erase' && s.erased.size === 0 && !s.moved && s.tapRegion) {
      c.onRegionPress(s.tapRegion); // silgi + dokunuş: bölgeyi beyaza döndür
    }
    setLive(null);
  }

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

  const byRegion = useMemo(() => {
    const m: Record<string, Stroke[]> = {};
    for (const s of strokes) (m[s.regionId] ??= []).push(s);
    return m;
  }, [strokes]);

  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const regions = useMemo(() => drawing.layers.filter((l) => l.kind === 'region'), [drawing]);

  return (
    <Animated.View style={[styles.paper, popStyle]}>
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
          <View
            style={styles.sheet}
            onLayout={(e) => {
              size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height };
            }}
          >
            <Svg width="100%" height="100%" viewBox={drawing.viewBox} preserveAspectRatio="xMidYMid meet">
              <Defs>
                {regions.map((l) => (
                  <ClipPath key={l.kind === 'region' ? l.id : ''} id={`clip-${l.kind === 'region' ? l.id : ''}`}>
                    <Path d={l.d} transform={matrixStr(l.transform)} clipRule={l.fillRule} />
                  </ClipPath>
                ))}
              </Defs>
              {drawing.layers.map((l, i) => {
                if (l.kind !== 'region') {
                  return <Path key={`s${i}`} d={l.d} transform={matrixStr(l.transform)} fill={l.fill} fillRule={l.fillRule} />;
                }
                const list = byRegion[l.id];
                const lv = live && live.regionId === l.id ? live : null;
                return (
                  <React.Fragment key={l.id}>
                    <Region id={l.id} d={l.d} transform={l.transform} fillRule={l.fillRule} fill={fills[l.id] ?? l.fill} onPress={press} />
                    {(list || lv) && (
                      <G clipPath={`url(#clip-${l.id})`}>
                        {list && <StrokePaths strokes={list} />}
                        {lv && <StrokePaths strokes={[lv]} />}
                      </G>
                    )}
                  </React.Fragment>
                );
              })}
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
            {mode !== 'fill' && (
              <View
                style={[StyleSheet.absoluteFill, Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'crosshair' } as object) : null]}
                {...pan.panHandlers}
              />
            )}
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
  sheet: { flex: 1, backgroundColor: '#FFFFFF' },
});
