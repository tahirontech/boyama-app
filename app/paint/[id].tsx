import { Ionicons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { Modal, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type ViewShot from 'react-native-view-shot';
import { captureRef } from 'react-native-view-shot';
import { getDrawing } from '../../src/assets/drawings';
import { ColorPalette } from '../../src/components/ColorPalette';
import { ColoringCanvas } from '../../src/components/ColoringCanvas';
import { Confetti } from '../../src/components/Confetti';
import { FunBackground } from '../../src/components/FunBackground';
import { ToyButton } from '../../src/components/ToyButton';
import { success, tap } from '../../src/lib/feedback';
import { useSound } from '../../src/lib/sound';
import { COLORS, FONT, PALETTE, PaletteColor } from '../../src/theme';

const MAX_UNDO = 50;
type Fills = Record<string, string>;

export default function Paint() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { play } = useSound();
  const drawing = getDrawing(String(id));

  const [fills, setFills] = useState<Fills>({});
  const [history, setHistory] = useState<Fills[]>([]);
  const [color, setColor] = useState<PaletteColor>(PALETTE[0]);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confetti, setConfetti] = useState(0);
  const [toast, setToast] = useState<{ text: string; ok: boolean; k: number } | null>(null);
  const shotRef = useRef<ViewShot>(null);
  const colorRef = useRef(color);
  colorRef.current = color;
  const fillsRef = useRef(fills);
  fillsRef.current = fills;

  const showToast = useCallback((text: string, ok = true) => {
    const k = Date.now();
    setToast({ text, ok, k });
    setTimeout(() => setToast((t) => (t && t.k === k ? null : t)), 2400);
  }, []);

  const onRegionPress = useCallback(
    (rid: string) => {
      const cur = fillsRef.current;
      const hex = colorRef.current.hex.toUpperCase();
      if ((cur[rid] ?? '#FFFFFF').toUpperCase() === hex) return;
      setHistory((h) => [...h.slice(-(MAX_UNDO - 1)), cur]);
      setFills({ ...cur, [rid]: hex });
      tap();
      play('fill');
    },
    [play]
  );

  const undo = () => {
    setHistory((h) => {
      if (!h.length) return h;
      setFills(h[h.length - 1]);
      play('undo');
      return h.slice(0, -1);
    });
  };

  const clearAll = () => {
    setConfirmClear(false);
    if (Object.keys(fills).length) setHistory((h) => [...h.slice(-(MAX_UNDO - 1)), fills]);
    setFills({});
  };

  const save = async () => {
    try {
      const uri = await captureRef(shotRef, { format: 'png', quality: 1, result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile' });
      if (Platform.OS === 'web') {
        const a = document.createElement('a');
        a.href = uri;
        a.download = `${drawing?.name ?? 'boyama'}.png`;
        a.click();
      } else {
        const perm = await MediaLibrary.requestPermissionsAsync(true);
        if (!perm.granted) {
          showToast('İzin gerekli', false);
          return;
        }
        await MediaLibrary.saveToLibraryAsync(uri);
      }
      success();
      play('save');
      setConfetti(Date.now());
      showToast('Kaydedildi!');
    } catch {
      showToast('Kaydedilemedi', false);
    }
  };

  if (!drawing) {
    return (
      <FunBackground>
        <View style={styles.missing}>
          <ToyButton color={COLORS.red} round height={64} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={32} color="#fff" />
          </ToyButton>
        </View>
      </FunBackground>
    );
  }

  const landscape = width > height;
  const wide = width >= 700;
  const toolSize = wide ? 68 : 56;

  const paletteSize = landscape
    ? Math.max(34, Math.min(64, Math.floor((height - insets.top - insets.bottom - toolSize - 130) / 6) - 14))
    : wide
      ? Math.min(64, Math.floor((width - 80) / 9) - 10)
      : Math.min(56, Math.floor((width - 60) / 6) - 10);
  const paletteCols = landscape ? 3 : wide ? 9 : 6;

  const palette = <ColorPalette selected={color.id} onSelect={setColor} size={paletteSize} columns={paletteCols} />;

  return (
    <FunBackground color="#FFE9A8">
      <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8, paddingLeft: insets.left + 14, paddingRight: insets.right + 14 }]}>
        <View style={styles.toolbar}>
          <ToyButton color={COLORS.red} round height={toolSize} onPress={() => router.back()} accessibilityLabel="Galeri">
            <Ionicons name="arrow-back" size={toolSize * 0.5} color="#fff" />
          </ToyButton>
          <View style={styles.toolRight}>
            <ToyButton color={COLORS.skyDark} round height={toolSize} onPress={undo} disabled={!history.length} accessibilityLabel="Geri al">
              <Ionicons name="arrow-undo" size={toolSize * 0.5} color="#fff" />
            </ToyButton>
            <ToyButton color={COLORS.orange} round height={toolSize} onPress={() => setConfirmClear(true)} accessibilityLabel="Temizle">
              <Ionicons name="trash" size={toolSize * 0.5} color="#fff" />
            </ToyButton>
            <ToyButton color={COLORS.green} round height={toolSize} onPress={save} accessibilityLabel="Kaydet">
              <Ionicons name="download" size={toolSize * 0.5} color="#fff" />
            </ToyButton>
          </View>
        </View>

        <View style={[styles.body, { flexDirection: landscape ? 'row' : 'column' }]}>
          <View style={styles.canvasWrap}>
            <ColoringCanvas ref={shotRef} drawing={drawing} fills={fills} onRegionPress={onRegionPress} />
          </View>
          <View style={[styles.paletteWrap, landscape ? { justifyContent: 'center' } : { paddingTop: 10 }]}>{palette}</View>
        </View>
      </View>

      <Confetti seed={confetti} />

      {toast && (
        <Animated.View key={toast.k} entering={ZoomIn.springify()} exiting={FadeOut} style={[styles.toast, { top: insets.top + 90, backgroundColor: toast.ok ? COLORS.green : COLORS.red }]} pointerEvents="none">
          <Ionicons name={toast.ok ? 'star' : 'alert-circle'} size={32} color="#FFE45C" />
          <Text style={styles.toastText}>{toast.text}</Text>
        </Animated.View>
      )}

      <Modal transparent visible={confirmClear} animationType="fade" onRequestClose={() => setConfirmClear(false)} supportedOrientations={['portrait', 'landscape']}>
        <View style={styles.backdrop}>
          <Animated.View entering={FadeInDown.springify()} style={styles.dialog}>
            <Text style={{ fontSize: 64 }}>🧽</Text>
            <Text style={styles.dialogTitle}>Baştan başlayalım mı?</Text>
            <View style={styles.dialogRow}>
              <ToyButton color={COLORS.red} round height={76} onPress={() => setConfirmClear(false)} accessibilityLabel="Hayır">
                <Ionicons name="close" size={44} color="#fff" />
              </ToyButton>
              <ToyButton color={COLORS.green} round height={76} onPress={clearAll} accessibilityLabel="Evet">
                <Ionicons name="checkmark" size={44} color="#fff" />
              </ToyButton>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </FunBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  toolRight: { flexDirection: 'row', gap: 16 },
  body: { flex: 1, gap: 12 },
  canvasWrap: { flex: 1, paddingBottom: 6 },
  paletteWrap: { alignItems: 'center' },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 40,
    borderBottomWidth: 6,
    borderColor: 'rgba(0,0,0,0.25)',
  },
  toastText: { fontFamily: FONT.bold, fontSize: 30, color: '#fff' },
  backdrop: { flex: 1, backgroundColor: 'rgba(59,46,90,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: {
    backgroundColor: '#fff',
    borderRadius: 36,
    borderBottomWidth: 8,
    borderColor: '#DCE6EE',
    padding: 32,
    alignItems: 'center',
    gap: 16,
    maxWidth: 420,
    width: '100%',
  },
  dialogTitle: { fontFamily: FONT.bold, fontSize: 30, color: COLORS.ink, textAlign: 'center' },
  dialogRow: { flexDirection: 'row', gap: 36, marginTop: 8 },
});
