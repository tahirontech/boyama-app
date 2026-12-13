import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getDrawing } from '../assets/drawings';
import { CelebrationOverlay } from '../components/CelebrationOverlay';
import { ColorStrip, GradientStrip, PatternStrip, StickerStrip } from '../components/ColorPalette';
import { ColoringCanvas, type CanvasHandle } from '../components/ColoringCanvas';
import { Confetti } from '../components/Confetti';
import { FunBackground } from '../components/FunBackground';
import {
  BucketIcon,
  EraserIcon,
  GradientBrushIcon,
  MarkerIcon,
  PatternTapeIcon,
  StickerStampIcon,
} from '../components/ToolIcons';
import { ToyButton } from '../components/ToyButton';
import { success, tap } from '../lib/feedback';
import { addFridgeArtwork } from '../lib/fridge';
import type { StickerStamp, Stroke } from '../lib/geometry';
import { PATTERNS, PatternDef } from '../lib/patterns';
import { useSound } from '../lib/sound';
import { STICKERS, StickerDef } from '../lib/stickers';
import {
  COLORS,
  FONT,
  GRADIENTS,
  GradientDef,
  PALETTE,
  PaletteColor,
} from '../theme';

const MAX_UNDO = 50;
type Fills = Record<string, string>;
type Snap = { fills: Fills; strokes: Stroke[]; stickers: StickerStamp[] };
type Tool = 'bucket' | 'marker' | 'gradient' | 'pattern' | 'sticker' | 'eraser';
type ToastKind = 'ok' | 'err' | 'info';

/** Çizim fırçaları için boyutlar (tuval boyutunun ~1/700'ü). [küçük, orta, büyük] */
const TOOL_SIZES: Record<Exclude<Tool, 'bucket' | 'sticker' | 'eraser'>, number[]> = {
  marker: [10, 20, 34],
  gradient: [16, 30, 50],
  pattern: [20, 34, 54],
};
/** Çıkartma / Damga boyutları [küçük, orta, büyük] */
const STICKER_SIZES = [52, 74, 102];
const ERASER_R = [10, 18, 30];
const DOT = [14, 22, 30];

/** Sağ araç çubuğundaki 6 araç ve sırası */
const TOOLS: { id: Tool; label: string }[] = [
  { id: 'bucket', label: 'Boya kovası' },
  { id: 'marker', label: 'Keçeli kalem' },
  { id: 'gradient', label: 'Gradyan fırçası' },
  { id: 'pattern', label: 'Desen fırçası' },
  { id: 'sticker', label: 'Çıkartma makinesi' },
  { id: 'eraser', label: 'Silgi' },
];

function ToolIcon({
  tool,
  size,
  color,
  gradientId,
  patternId,
}: {
  tool: Tool;
  size: number;
  color: string;
  gradientId: string;
  patternId: string;
}) {
  switch (tool) {
    case 'bucket':
      return <BucketIcon size={size} color={color} />;
    case 'marker':
      return <MarkerIcon size={size} color={color} />;
    case 'gradient':
      return <GradientBrushIcon size={size} gradientId={gradientId} />;
    case 'pattern':
      return <PatternTapeIcon size={size} patternId={patternId} />;
    case 'sticker':
      return <StickerStampIcon size={size} />;
    default:
      return <EraserIcon size={size} color={color} />;
  }
}

export default function PaintScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { play } = useSound();
  const drawing = getDrawing(String(id));

  const [fills, setFills] = useState<Fills>({});
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [stickers, setStickers] = useState<StickerStamp[]>([]);
  const [history, setHistory] = useState<Snap[]>([]);
  const [color, setColor] = useState<PaletteColor>(PALETTE[0]);
  const [gradient, setGradient] = useState<GradientDef>(GRADIENTS[0]);
  const [pattern, setPattern] = useState<PatternDef>(PATTERNS[0]);
  const [sticker, setSticker] = useState<StickerDef>(STICKERS[0]);
  const [tool, setTool] = useState<Tool>('gradient');
  const [sizeIdx, setSizeIdx] = useState(1);
  const [confirmClear, setConfirmClear] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [celebrationUri, setCelebrationUri] = useState<string | null>(null);
  const [celebrationB64, setCelebrationB64] = useState<string | null>(null);
  const [hanging, setHanging] = useState(false);
  const [confetti, setConfetti] = useState(0);
  const [toast, setToast] = useState<{ text: string; kind: ToastKind; k: number } | null>(null);
  const shotRef = useRef<CanvasHandle>(null);
  const colorRef = useRef(color);
  colorRef.current = color;
  const toolRef = useRef(tool);
  toolRef.current = tool;
  const fillsRef = useRef(fills);
  fillsRef.current = fills;
  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;
  const stickersRef = useRef(stickers);
  stickersRef.current = stickers;

  const pushHistory = useCallback(() => {
    const snap: Snap = {
      fills: fillsRef.current,
      strokes: strokesRef.current,
      stickers: stickersRef.current,
    };
    setHistory((h) => [...h.slice(-(MAX_UNDO - 1)), snap]);
  }, []);

  const showToast = useCallback((text: string, kind: ToastKind = 'ok') => {
    const k = Date.now();
    setToast({ text, kind, k });
    setTimeout(() => setToast((t) => (t && t.k === k ? null : t)), 2200);
  }, []);

  /** Boya kovası dokunuşu (veya silgiyle dokunulan bölgenin zeminini beyaza döndürme). */
  const onRegionPress = useCallback(
    (rid: string) => {
      const cur = fillsRef.current;
      const hex = (toolRef.current === 'eraser' ? '#FFFFFF' : colorRef.current.hex).toUpperCase();
      if ((cur[rid] ?? '#FFFFFF').toUpperCase() === hex) return;
      pushHistory();
      setFills({ ...cur, [rid]: hex });
      tap();
      play('fill');
    },
    [play, pushHistory]
  );

  const onStrokeCommit = useCallback(
    (s: Stroke) => {
      pushHistory();
      setStrokes((a) => [...a, s]);
      tap();
      play('fill');
    },
    [play, pushHistory]
  );

  /** Tek dokunuşta basılan çıkartmayı veya tek sürükleme serisini tek Geri Al adımı olarak kaydeder. */
  const onStickersCommit = useCallback(
    (batch: StickerStamp[]) => {
      if (!batch.length) return;
      pushHistory();
      setStickers((prev) => [...prev, ...batch]);
      play('fill');
    },
    [play, pushHistory]
  );

  const onEraseStickers = useCallback((ids: number[]) => {
    setStickers((prev) => prev.filter((st) => !ids.includes(st.id)));
  }, []);

  const selectColor = (c: PaletteColor) => {
    if (c.premium) {
      showToast('Yakında • Premium', 'info');
      return;
    }
    setColor(c);
    if (tool === 'eraser') setTool('bucket');
  };

  const selectGradient = (g: GradientDef) => {
    if (g.premium) {
      showToast('Yakında • Premium', 'info');
      return;
    }
    setGradient(g);
  };

  const selectPattern = (p: PatternDef) => {
    if (p.premium) {
      showToast('Yakında • Premium', 'info');
      return;
    }
    setPattern(p);
  };

  const selectSticker = (s: StickerDef) => {
    if (s.premium) {
      showToast('Yakında • Premium', 'info');
      return;
    }
    setSticker(s);
  };

  const undo = () => {
    setHistory((h) => {
      if (!h.length) return h;
      const s = h[h.length - 1];
      setFills(s.fills);
      setStrokes(s.strokes);
      setStickers(s.stickers);
      play('undo');
      return h.slice(0, -1);
    });
  };

  const clearAll = () => {
    setConfirmClear(false);
    if (Object.keys(fills).length || strokes.length || stickers.length) pushHistory();
    setFills({});
    setStrokes([]);
    setStickers([]);
  };

  /** Sol üst yeşil Onay (Tik) butonu: eserin anlık görüntüsünü alıp "Boyadığın Canlansın!" kutlama ekranını açar. */
  const openCelebration = () => {
    const b64 = shotRef.current?.snapshot() ?? null;
    if (b64) {
      setCelebrationB64(b64);
      setCelebrationUri(`data:image/png;base64,${b64}`);
    }
    success();
    play('celebrate');
    setCelebrating(true);
  };

  /** "Buzdolabına As": eseri uygulama içi Buzdolabım'a (ve mobilde izin varsa galeriye) kaydedip galeriye yönlendirir. */
  const hangOnFridge = async () => {
    if (!drawing || hanging) return;
    setHanging(true);
    try {
      const b64 = celebrationB64 ?? shotRef.current?.snapshot();
      if (b64) {
        const dataUri = `data:image/png;base64,${b64}`;
        await addFridgeArtwork({
          drawingId: drawing.id,
          name: drawing.name,
          dataUri,
        });
        if (Platform.OS !== 'web') {
          try {
            const perm = await MediaLibrary.requestPermissionsAsync(true);
            if (perm.granted) {
              const uri = `${FileSystem.cacheDirectory}boyama-${Date.now()}.png`;
              await FileSystem.writeAsStringAsync(uri, b64, { encoding: FileSystem.EncodingType.Base64 });
              await MediaLibrary.saveToLibraryAsync(uri);
            }
          } catch {
            /* medya kütüphanesi izni yoksa bile Buzdolabım kaydı tamamlandı */
          }
        }
      }
      success();
      play('save');
      setCelebrating(false);
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace({ pathname: '/gallery', params: { tab: 'fridge' } });
      }
    } finally {
      setHanging(false);
    }
  };

  const save = async () => {
    try {
      const b64 = shotRef.current?.snapshot();
      if (!b64) throw new Error('snapshot');
      if (Platform.OS === 'web') {
        const a = document.createElement('a');
        a.href = `data:image/png;base64,${b64}`;
        a.download = `${drawing?.name ?? 'boyama'}.png`;
        a.click();
      } else {
        const perm = await MediaLibrary.requestPermissionsAsync(true);
        if (!perm.granted) {
          showToast('İzin gerekli', 'err');
          return;
        }
        const uri = `${FileSystem.cacheDirectory}boyama-${Date.now()}.png`;
        await FileSystem.writeAsStringAsync(uri, b64, { encoding: FileSystem.EncodingType.Base64 });
        await MediaLibrary.saveToLibraryAsync(uri);
      }
      success();
      play('save');
      setConfetti(Date.now());
      showToast('Kaydedildi!');
    } catch {
      showToast('Kaydedilemedi', 'err');
    }
  };

  if (!drawing) {
    return (
      <FunBackground color="#FFF1D0">
        <View style={styles.missing}>
          <ToyButton color={COLORS.red} round height={64} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={32} color="#fff" />
          </ToyButton>
        </View>
      </FunBackground>
    );
  }

  const availH = height - insets.top - insets.bottom - 20;
  const leftBtn = Math.max(46, Math.min(76, Math.floor((availH - 3 * 14 - 4 * 6) / 4)));
  const toolBtn = Math.max(44, Math.min(62, Math.floor((availH - 48 - 6 * 16) / 6)));
  const swatch = Math.max(40, Math.min(58, Math.floor(availH / 7)));

  const mode =
    tool === 'bucket'
      ? 'fill'
      : tool === 'sticker'
        ? 'stamp'
        : tool === 'eraser'
          ? 'erase'
          : 'draw';

  const drawTool = tool === 'bucket' || tool === 'sticker' || tool === 'eraser' ? 'marker' : tool;
  const brush = {
    tool: drawTool,
    color: color.hex,
    size: TOOL_SIZES[drawTool][sizeIdx],
    gradientId: gradient.id,
    patternId: pattern.id,
  } as const;
  const stickerSpec = {
    stickerId: sticker.id,
    size: STICKER_SIZES[sizeIdx],
  } as const;
  const sizesActive = tool !== 'bucket';

  const toastBg = toast?.kind === 'ok' ? COLORS.green : toast?.kind === 'err' ? COLORS.red : COLORS.purple;
  const toastIcon = toast?.kind === 'ok' ? 'star' : toast?.kind === 'err' ? 'alert-circle' : 'lock-closed';

  const renderPaletteStrip = () => {
    if (tool === 'gradient') {
      return <GradientStrip selected={gradient.id} onSelect={selectGradient} size={swatch} height={availH} />;
    }
    if (tool === 'pattern') {
      return <PatternStrip selected={pattern.id} onSelect={selectPattern} size={swatch} height={availH} />;
    }
    if (tool === 'sticker') {
      return <StickerStrip selected={sticker.id} onSelect={selectSticker} size={swatch} height={availH} />;
    }
    return <ColorStrip selected={color.id} onSelect={selectColor} size={swatch} height={availH} />;
  };

  return (
    <FunBackground color="#FFF1D0">
      <View
        style={[
          styles.root,
          {
            paddingTop: insets.top + 10,
            paddingBottom: insets.bottom + 10,
            paddingLeft: insets.left + 14,
            paddingRight: insets.right + 14,
          },
        ]}
      >
        {/* SOL RAY */}
        <View style={styles.leftRail}>
          <View style={styles.railGroup}>
            <ToyButton
              color={COLORS.green}
              round
              height={leftBtn}
              onPress={openCelebration}
              accessibilityLabel="Onayla ve Kutla"
            >
              <Ionicons name="checkmark" size={leftBtn * 0.62} color="#fff" />
            </ToyButton>
            <ToyButton color={COLORS.skyDark} round height={leftBtn} onPress={save} accessibilityLabel="Kaydet">
              <Ionicons name="download" size={leftBtn * 0.5} color="#fff" />
            </ToyButton>
          </View>
          <View style={styles.railGroup}>
            <ToyButton color={COLORS.red} round height={leftBtn} onPress={() => setConfirmClear(true)} accessibilityLabel="Temizle">
              <Ionicons name="trash" size={leftBtn * 0.5} color="#fff" />
            </ToyButton>
            <ToyButton color="#FFA726" round height={leftBtn} onPress={undo} disabled={!history.length} accessibilityLabel="Geri al">
              <Ionicons name="arrow-undo" size={leftBtn * 0.5} color="#fff" />
            </ToyButton>
          </View>
        </View>

        {/* ORTA: SKIA TUVALİ */}
        <View style={styles.canvasWrap}>
          <ColoringCanvas
            ref={shotRef}
            drawing={drawing}
            fills={fills}
            strokes={strokes}
            stickers={stickers}
            mode={mode}
            brush={brush}
            sticker={stickerSpec}
            eraserRadius={ERASER_R[sizeIdx]}
            onRegionPress={onRegionPress}
            onStrokeCommit={onStrokeCommit}
            onStickersCommit={onStickersCommit}
            onBeginEraseStickers={pushHistory}
            onEraseStickers={onEraseStickers}
          />
        </View>

        {/* SAĞ DOCKED RAY: araca göre dinamik palet şeridi (iç) + 6 araçlık çubuk (dış) */}
        <View style={styles.rightRail}>
          {renderPaletteStrip()}
          <View style={[styles.toolCol, { height: availH }]}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.toolScroll}>
              {TOOLS.map((t) => {
                const on = tool === t.id;
                return (
                  <View key={t.id} style={[styles.toolWrap, on && styles.toolOn]}>
                    <ToyButton
                      color={on ? '#FFFFFF' : '#DDE5F0'}
                      round
                      height={toolBtn}
                      onPress={() => setTool(t.id)}
                      accessibilityLabel={t.label}
                    >
                      <ToolIcon
                        tool={t.id}
                        size={toolBtn * 0.78}
                        color={color.hex}
                        gradientId={gradient.id}
                        patternId={pattern.id}
                      />
                    </ToyButton>
                  </View>
                );
              })}
            </ScrollView>
            <View style={[styles.sizes, !sizesActive && { opacity: 0.35 }]} pointerEvents={sizesActive ? 'auto' : 'none'}>
              {DOT.map((d, i) => (
                <Pressable
                  key={i}
                  onPress={() => setSizeIdx(i)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Boyut ${i + 1}`}
                  style={styles.dotBox}
                >
                  <View
                    style={{
                      width: d,
                      height: d,
                      borderRadius: d / 2,
                      backgroundColor: sizeIdx === i ? '#3B2E5A' : '#9AA3B8',
                      borderWidth: 2,
                      borderColor: sizeIdx === i ? '#FFD23F' : 'transparent',
                    }}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </View>

      <Confetti seed={confetti} />

      {toast && (
        <Animated.View
          key={toast.k}
          entering={ZoomIn.springify()}
          exiting={FadeOut}
          style={[styles.toast, { top: insets.top + 16, backgroundColor: toastBg }]}
          pointerEvents="none"
        >
          <Ionicons name={toastIcon} size={28} color="#FFE45C" />
          <Text style={styles.toastText}>{toast.text}</Text>
        </Animated.View>
      )}

      {/* "Boyadığın Canlansın!" Kutlama Ekranı */}
      <CelebrationOverlay
        visible={celebrating}
        imageUri={celebrationUri}
        drawingName={drawing.name}
        saving={hanging}
        onHangOnFridge={hangOnFridge}
        onContinuePainting={() => setCelebrating(false)}
      />

      <Modal
        transparent
        visible={confirmClear}
        animationType="fade"
        onRequestClose={() => setConfirmClear(false)}
        supportedOrientations={['landscape']}
      >
        <View style={styles.backdrop}>
          <Animated.View entering={FadeInDown.springify()} style={styles.dialog}>
            <Text style={{ fontSize: 56 }}>🧽</Text>
            <Text style={styles.dialogTitle}>Baştan başlayalım mı?</Text>
            <View style={styles.dialogRow}>
              <ToyButton color={COLORS.red} round height={72} onPress={() => setConfirmClear(false)} accessibilityLabel="Hayır">
                <Ionicons name="close" size={42} color="#fff" />
              </ToyButton>
              <ToyButton color={COLORS.green} round height={72} onPress={clearAll} accessibilityLabel="Evet">
                <Ionicons name="checkmark" size={42} color="#fff" />
              </ToyButton>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </FunBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', gap: 14 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  leftRail: { justifyContent: 'space-between', alignItems: 'center' },
  railGroup: { gap: 14, alignItems: 'center' },
  canvasWrap: { flex: 1 },
  rightRail: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  toolCol: { width: 92, alignItems: 'center' },
  toolScroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 6, paddingVertical: 4 },
  toolWrap: { padding: 3, borderRadius: 60, borderWidth: 3, borderColor: 'transparent' },
  toolOn: { borderColor: '#3B2E5A', backgroundColor: 'rgba(255,255,255,0.7)' },
  sizes: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    width: 92,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: '#E3D2A8',
  },
  dotBox: { width: 30, height: 36, alignItems: 'center', justifyContent: 'center' },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 26,
    paddingVertical: 10,
    borderRadius: 40,
    borderBottomWidth: 6,
    borderColor: 'rgba(0,0,0,0.25)',
  },
  toastText: { fontFamily: FONT.bold, fontSize: 26, color: '#fff' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(59,46,90,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    backgroundColor: '#fff',
    borderRadius: 36,
    borderBottomWidth: 8,
    borderColor: '#DCE6EE',
    padding: 24,
    alignItems: 'center',
    gap: 12,
    maxWidth: 420,
    width: '100%',
  },
  dialogTitle: { fontFamily: FONT.bold, fontSize: 28, color: COLORS.ink, textAlign: 'center' },
  dialogRow: { flexDirection: 'row', gap: 36, marginTop: 4 },
});
