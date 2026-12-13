import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tap } from '../lib/feedback';
import { useSound } from '../lib/sound';
import { COLORS, FONT } from '../theme';
import { Confetti } from './Confetti';
import { ToyButton } from './ToyButton';

interface Props {
  visible: boolean;
  imageUri: string | null;
  drawingName: string;
  saving?: boolean;
  onHangOnFridge: () => void;
  onContinuePainting: () => void;
}

export function CelebrationOverlay({
  visible,
  imageUri,
  drawingName,
  saving,
  onHangOnFridge,
  onContinuePainting,
}: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { play } = useSound();
  const [confettiSeed, setConfettiSeed] = useState(0);

  // Squash & Stretch + Wiggle (Zıplama ve Sallanma) değerleri
  const ty = useSharedValue(0);
  const sx = useSharedValue(1);
  const sy = useSharedValue(1);
  const rot = useSharedValue(0);
  const haloRot = useSharedValue(0);

  const runDance = useCallback(() => {
    const outQ = Easing.out(Easing.quad);
    const inQ = Easing.in(Easing.quad);
    const ioS = Easing.inOut(Easing.sin);

    // ~3.6 saniyelik 4 neşeli zıplama döngüsü
    ty.value = withSequence(
      withTiming(12, { duration: 90, easing: outQ }),
      // 1. Zıplama
      withTiming(-24, { duration: 220, easing: outQ }),
      withTiming(-16, { duration: 150, easing: ioS }),
      withTiming(6, { duration: 170, easing: inQ }),
      // 2. Zıplama
      withTiming(-22, { duration: 210, easing: outQ }),
      withTiming(-14, { duration: 150, easing: ioS }),
      withTiming(5, { duration: 165, easing: inQ }),
      // 3. Zıplama
      withTiming(-20, { duration: 210, easing: outQ }),
      withTiming(-13, { duration: 145, easing: ioS }),
      withTiming(5, { duration: 165, easing: inQ }),
      // 4. Zıplama
      withTiming(-17, { duration: 200, easing: outQ }),
      withTiming(-10, { duration: 140, easing: ioS }),
      withTiming(4, { duration: 155, easing: inQ }),
      withSpring(0, { damping: 9, stiffness: 180 })
    );

    sx.value = withSequence(
      withTiming(0.6, { duration: 10 }),
      withTiming(1.09, { duration: 90 }),
      // 1
      withTiming(0.93, { duration: 220 }),
      withTiming(0.97, { duration: 150 }),
      withTiming(1.08, { duration: 170 }),
      // 2
      withTiming(0.94, { duration: 210 }),
      withTiming(0.98, { duration: 150 }),
      withTiming(1.07, { duration: 165 }),
      // 3
      withTiming(0.95, { duration: 210 }),
      withTiming(0.98, { duration: 145 }),
      withTiming(1.06, { duration: 165 }),
      // 4
      withTiming(0.95, { duration: 200 }),
      withTiming(0.99, { duration: 140 }),
      withTiming(1.05, { duration: 155 }),
      withSpring(1, { damping: 8, stiffness: 190 })
    );

    sy.value = withSequence(
      withTiming(0.6, { duration: 10 }),
      withTiming(0.9, { duration: 90 }),
      // 1
      withTiming(1.08, { duration: 220 }),
      withTiming(1.03, { duration: 150 }),
      withTiming(0.92, { duration: 170 }),
      // 2
      withTiming(1.07, { duration: 210 }),
      withTiming(1.02, { duration: 150 }),
      withTiming(0.93, { duration: 165 }),
      // 3
      withTiming(1.06, { duration: 210 }),
      withTiming(1.02, { duration: 145 }),
      withTiming(0.94, { duration: 165 }),
      // 4
      withTiming(1.05, { duration: 200 }),
      withTiming(1.01, { duration: 140 }),
      withTiming(0.95, { duration: 155 }),
      withSpring(1, { damping: 8, stiffness: 190 })
    );

    rot.value = withSequence(
      withTiming(0, { duration: 90 }),
      // 1. Sağa-sola tatlı sallanma
      withTiming(-6.5, { duration: 220, easing: ioS }),
      withTiming(5.5, { duration: 150, easing: ioS }),
      withTiming(-2, { duration: 170, easing: ioS }),
      // 2.
      withTiming(6.5, { duration: 210, easing: ioS }),
      withTiming(-5, { duration: 150, easing: ioS }),
      withTiming(2, { duration: 165, easing: ioS }),
      // 3.
      withTiming(-5.5, { duration: 210, easing: ioS }),
      withTiming(4.5, { duration: 145, easing: ioS }),
      withTiming(-1.5, { duration: 165, easing: ioS }),
      // 4.
      withTiming(5, { duration: 200, easing: ioS }),
      withTiming(-3.5, { duration: 140, easing: ioS }),
      withTiming(1.5, { duration: 155, easing: ioS }),
      withSpring(0, { damping: 9, stiffness: 180 })
    );
  }, [rot, sx, sy, ty]);

  useEffect(() => {
    if (!visible) return;
    setConfettiSeed(Date.now());
    haloRot.value = 0;
    haloRot.value = withRepeat(withTiming(360, { duration: 16000, easing: Easing.linear }), -1);
    runDance();
  }, [visible, haloRot, runDance]);

  const cardAnim = useAnimatedStyle(() => ({
    transform: [
      { translateY: ty.value },
      { rotate: `${rot.value}deg` },
      { scaleX: sx.value },
      { scaleY: sy.value },
    ],
  }));

  const haloAnim = useAnimatedStyle(() => ({
    transform: [{ rotate: `${haloRot.value}deg` }],
  }));

  if (!visible) return null;

  const compact = height < 520;
  const availH = height - insets.top - insets.bottom - (compact ? 16 : 28);
  const btnH = compact ? 52 : 66;
  const titleSize = compact ? 26 : 36;
  const cardH = Math.max(150, availH - btnH - (compact ? 74 : 108));
  const cardW = Math.min(width - insets.left - insets.right - 60, Math.round(cardH * 1.42));
  const haloSize = Math.min(cardW, cardH) * 1.18;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onContinuePainting}
      supportedOrientations={['landscape']}
    >
      <View
        style={[
          styles.backdrop,
          {
            paddingTop: insets.top + (compact ? 8 : 14),
            paddingBottom: insets.bottom + (compact ? 10 : 16),
            paddingLeft: insets.left + 20,
            paddingRight: insets.right + 20,
          },
        ]}
      >
        {/* Yumuşak dönen kutlama ışık halesi */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.halo,
            {
              width: haloSize,
              height: haloSize,
              borderRadius: haloSize / 2,
            },
            haloAnim,
          ]}
        >
          <View style={[styles.ray, { transform: [{ rotate: '0deg' }] }]} />
          <View style={[styles.ray, { transform: [{ rotate: '45deg' }] }]} />
          <View style={[styles.ray, { transform: [{ rotate: '90deg' }] }]} />
          <View style={[styles.ray, { transform: [{ rotate: '135deg' }] }]} />
        </Animated.View>

        {/* Başlık */}
        <Animated.View entering={FadeIn.duration(260)} style={styles.titlePill}>
          <Text style={{ fontSize: compact ? 24 : 30 }}>🌟</Text>
          <Text style={[styles.title, { fontSize: titleSize }]}>Harika Oldu!</Text>
          <Text style={{ fontSize: compact ? 24 : 30 }}>🎉</Text>
        </Animated.View>

        {/* Canlanan Boyama Eseri Kartı */}
        <View style={styles.stage}>
          <Pressable
            onPress={() => {
              tap();
              play('celebrate');
              setConfettiSeed(Date.now());
              runDance();
            }}
            accessibilityRole="button"
            accessibilityLabel={`${drawingName} eseri`}
          >
            <Animated.View style={[styles.artFrame, { width: cardW, height: cardH }, cardAnim]}>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.artImage} resizeMode="contain" />
              ) : null}
              <Text style={[styles.cornerStar, { top: -14, left: -14 }]}>✨</Text>
              <Text style={[styles.cornerStar, { top: -16, right: -14 }]}>⭐</Text>
              <Text style={[styles.cornerStar, { bottom: -12, right: -12 }]}>🌟</Text>
            </Animated.View>
          </Pressable>
        </View>

        {/* Alt Aksiyon Butonları */}
        <View style={styles.actions}>
          <ToyButton
            color={COLORS.green}
            height={btnH}
            depth={7}
            radius={38}
            disabled={saving}
            onPress={onHangOnFridge}
            accessibilityLabel="Buzdolabına As"
          >
            <Text style={{ fontSize: compact ? 22 : 28 }}>🧲</Text>
            <Text style={[styles.btnLabel, { fontSize: compact ? 20 : 25 }]}>Buzdolabına As</Text>
          </ToyButton>

          <ToyButton
            color={COLORS.orange}
            height={btnH}
            depth={7}
            radius={38}
            disabled={saving}
            onPress={onContinuePainting}
            accessibilityLabel="Boyamaya Devam Et"
          >
            <Ionicons name="color-palette" size={compact ? 24 : 30} color="#fff" />
            <Text style={[styles.btnLabel, { fontSize: compact ? 20 : 25 }]}>Boyamaya Devam Et</Text>
          </ToyButton>
        </View>

        {/* Konfeti ve Yıldız Yağmuru */}
        <Confetti seed={confettiSeed} count={68} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(42, 28, 84, 0.82)',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  halo: {
    position: 'absolute',
    top: '16%',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.2,
  },
  ray: {
    position: 'absolute',
    width: '100%',
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFE066',
  },
  titlePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 24,
    paddingVertical: 6,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: 'rgba(255, 224, 102, 0.55)',
  },
  title: {
    fontFamily: FONT.bold,
    color: '#FFE66D',
    textShadowColor: 'rgba(25, 14, 54, 0.85)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 2,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  artFrame: {
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    padding: 12,
    borderWidth: 5,
    borderBottomWidth: 11,
    borderColor: '#FFD23F',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  artImage: {
    flex: 1,
    width: '100%',
    height: '100%',
    borderRadius: 18,
  },
  cornerStar: {
    position: 'absolute',
    fontSize: 30,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    flexWrap: 'wrap',
  },
  btnLabel: {
    fontFamily: FONT.bold,
    color: '#FFFFFF',
  },
});
