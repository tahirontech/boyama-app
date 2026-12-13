import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ParentModal, PremiumModal } from '../src/components/HomeModals';
import { SkyCloudBackground } from '../src/components/SkyCloudBackground';
import { ToyButton } from '../src/components/ToyButton';
import { ArchedTitle, UNIVERSE_LIST, type UniverseDef, UniverseIsland } from '../src/components/UniverseIsland';
import { tap } from '../src/lib/feedback';
import { useFridgeArtworks } from '../src/lib/fridge';
import { useSound } from '../src/lib/sound';
import { COLORS, FONT } from '../src/theme';

const SPRING_CFG = { damping: 16, stiffness: 140 };

/** Sol üst: Bulut şeklinde "Ebeveynler İçin" butonu */
function CloudParentButton({ compact, onPress }: { compact: boolean; onPress: () => void }) {
  const s = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const w = compact ? 182 : 214;
  const h = compact ? 56 : 64;

  return (
    <Pressable
      onPressIn={() => (s.value = withSpring(0.94, { damping: 14 }))}
      onPressOut={() => (s.value = withSpring(1, { damping: 8 }))}
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel="Ebeveynler İçin"
    >
      <Animated.View style={[{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }, st]}>
        <Svg width={w} height={h} viewBox="0 0 216 66" style={StyleSheet.absoluteFill}>
          {/* 3D Bulut alt gölgesi */}
          <Path
            d="M 28 60 C 12 60 6 44 18 35 C 18 18 40 10 56 20 C 66 5 96 5 108 18 C 122 8 152 10 162 24 C 186 22 204 38 194 52 C 198 58 190 60 178 60 Z"
            fill="#A9D6F5"
            transform="translate(0, 4)"
          />
          <Path
            d="M 28 60 C 12 60 6 44 18 35 C 18 18 40 10 56 20 C 66 5 96 5 108 18 C 122 8 152 10 162 24 C 186 22 204 38 194 52 C 198 58 190 60 178 60 Z"
            fill="#FFFFFF"
            stroke="#CBE6FA"
            strokeWidth={2.5}
          />
        </Svg>
        <View style={styles.cloudLabelRow}>
          <Ionicons name="shield-checkmark" size={compact ? 17 : 20} color="#3B82F6" />
          <Text style={[styles.cloudText, compact && { fontSize: 13 }]}>Ebeveynler İçin</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

/** Sol alt: Mıknatıslı Mini Buzdolabı Sergim ikonu */
function FridgeMiniIcon({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 44 44">
      <Rect x="7" y="4" width="30" height="36" rx="6" fill="#E0F2FE" stroke="#3B2E5A" strokeWidth={2.4} />
      <Path d="M 7 18 H 37" stroke="#3B2E5A" strokeWidth={2.2} />
      <Rect x="11" y="9" width="3" height="6" rx="1.5" fill="#3B2E5A" />
      <Rect x="11" y="22" width="3" height="9" rx="1.5" fill="#3B2E5A" />
      {/* Buzdolabı üzerindeki resim + kırmızı mıknatıs */}
      <Rect x="18" y="21" width="14" height="14" rx="2.5" fill="#FFFFFF" stroke="#3B2E5A" strokeWidth={1.8} />
      <Path d="M 20 32 L 24 26 L 27 29 L 29 27 L 31 32 Z" fill="#38D97A" />
      <Circle cx="25" cy="21" r="3" fill="#FF5A5F" stroke="#3B2E5A" strokeWidth={1.5} />
    </Svg>
  );
}

/** Sağ alt: Hafifçe zıplayan / parıldayan "✨ Sihirli Kazı-Kazan" hızlı erişim kartı */
function MagicQuickCard({ compact, onPress }: { compact: boolean; onPress: () => void }) {
  const bob = useSharedValue(0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    bob.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.sin) })
      ),
      -1
    );
  }, [bob]);

  const anim = useAnimatedStyle(() => ({
    transform: [{ translateY: -5 * bob.value }, { scale: pressScale.value * (1 + 0.03 * bob.value) }],
  }));

  return (
    <Pressable
      onPressIn={() => (pressScale.value = withSpring(0.93, { damping: 14 }))}
      onPressOut={() => (pressScale.value = withSpring(1, { damping: 8 }))}
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel="Sihirli Kazı-Kazan"
    >
      <Animated.View style={[styles.magicCard, compact && styles.magicCardCompact, anim]}>
        <View style={styles.magicSparkleTop}>
          <Text style={{ fontSize: compact ? 16 : 20 }}>✨</Text>
        </View>
        <Text style={{ fontSize: compact ? 22 : 28 }}>☁️</Text>
        <View>
          <Text style={[styles.magicTitle, compact && { fontSize: 13.5, lineHeight: 16 }]}>Sihirli</Text>
          <Text style={[styles.magicTitle, compact && { fontSize: 13.5, lineHeight: 16 }]}>Kazı-Kazan</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

/** Ortadaki aktif evrenin arkasında (zIndex: 1) duran yumuşak beyaz parlama halesi */
function HeroGlow({ size }: { size: number }) {
  return (
    <View pointerEvents="none" style={[styles.heroGlowWrap, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 200 200">
        <Defs>
          <RadialGradient id="heroGlowGrad" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.82" />
            <Stop offset="48%" stopColor="#FFFBEB" stopOpacity="0.44" />
            <Stop offset="78%" stopColor="#FFFFFF" stopOpacity="0.14" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="100" cy="100" r="100" fill="url(#heroGlowGrad)" />
      </Svg>
    </View>
  );
}

/** Ekran kenarında duran dairesel yumuşak gezinme oku (< veya >) */
function SoftNavArrow({
  direction,
  size,
  onPress,
}: {
  direction: 'back' | 'forward';
  size: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      hitSlop={10}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={direction === 'back' ? 'Önceki evren' : 'Sonraki evren'}
      style={({ pressed }) => [
        styles.softArrowCircle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          transform: [{ scale: pressed ? 0.9 : 1 }],
        },
      ]}
    >
      <Ionicons
        name={direction === 'back' ? 'chevron-back' : 'chevron-forward'}
        size={Math.round(size * 0.56)}
        color={COLORS.ink}
      />
    </Pressable>
  );
}

/**
 * Tek bir evren kartı: sonsuz döngüde konumlanır ve kendi kategori başlığını
 * adanın merkezini pivot alan yörünge yayı (orbital arc) üzerinde döndürür.
 */
function OrbitalUniverseCard({
  universe,
  index,
  total,
  activeIndex,
  carouselPos,
  floatY,
  centerImageSize,
  centerWrapperSize,
  sideRatio,
  sideDistance,
  orbitTopY,
  titleFontSize,
  onPress,
}: {
  universe: UniverseDef;
  index: number;
  total: number;
  activeIndex: number;
  carouselPos: SharedValue<number>;
  floatY: SharedValue<number>;
  centerImageSize: number;
  centerWrapperSize: number;
  sideRatio: number;
  sideDistance: number;
  orbitTopY: number;
  titleFontSize: number;
  onPress: (circularProgress: number) => void;
}) {
  const prevIndex = (activeIndex - 1 + total) % total;
  const nextIndex = (activeIndex + 1) % total;
  const isInteractive = index === activeIndex || index === prevIndex || index === nextIndex;

  const cardAnimStyle = useAnimatedStyle(() => {
    const rawDiff = index - carouselPos.value;
    const progress = rawDiff - total * Math.round(rawDiff / total);
    const absP = Math.abs(progress);

    const cardX = interpolate(
      progress,
      [-2, -1, 0, 1, 2],
      [-sideDistance * 1.65, -sideDistance, 0, sideDistance, sideDistance * 1.65],
      Extrapolation.CLAMP
    );
    const cardOpacity = interpolate(absP, [0, 1, 1.65, 2], [1, 0.82, 0, 0], Extrapolation.CLAMP);
    const activeWeight = Math.max(0, 1 - absP);
    const bobY = floatY.value * activeWeight;

    return {
      opacity: cardOpacity,
      zIndex: Math.round(10 - Math.min(2, absP) * 4),
      transform: [{ translateX: cardX }, { translateY: bobY }],
    };
  });

  const islandAnimStyle = useAnimatedStyle(() => {
    const rawDiff = index - carouselPos.value;
    const progress = rawDiff - total * Math.round(rawDiff / total);
    const absP = Math.abs(progress);
    const islandScale = interpolate(absP, [0, 1, 2], [1, sideRatio, sideRatio * 0.72], Extrapolation.CLAMP);

    return {
      transform: [{ scale: islandScale }],
    };
  });

  const titleAnimStyle = useAnimatedStyle(() => {
    const rawDiff = index - carouselPos.value;
    const progress = rawDiff - total * Math.round(rawDiff / total);
    const clampedP = Math.max(-1.2, Math.min(1.2, progress));
    const absP = Math.abs(clampedP);

    // Polar yörünge matematiği: merkezde (0, -orbitTopY) & 0deg; yan omuzlarda ±40deg yay
    const deg = clampedP * 40;
    const rad = (deg * Math.PI) / 180;
    const orbitR = orbitTopY * interpolate(absP, [0, 1], [1, 0.88], Extrapolation.CLAMP);
    const titleX = orbitR * Math.sin(rad);
    const titleY = -orbitR * Math.cos(rad);
    const titleScale = interpolate(absP, [0, 1], [1, 0.65], Extrapolation.CLAMP);
    const titleOpacity = interpolate(absP, [0, 0.78, 1], [1, 0.25, 0], Extrapolation.CLAMP);

    return {
      opacity: titleOpacity,
      transform: [
        { translateX: titleX },
        { translateY: titleY },
        { rotate: `${deg}deg` },
        { scale: titleScale },
      ],
    };
  });

  const rawDiffStatic = index - activeIndex;
  const staticProgress = rawDiffStatic - total * Math.round(rawDiffStatic / total);
  const hitSize = Math.round(centerImageSize * (staticProgress === 0 ? 0.74 : sideRatio * 0.76));

  return (
    <Animated.View
      pointerEvents={isInteractive ? 'box-none' : 'none'}
      style={[
        styles.orbitalCard,
        {
          width: centerWrapperSize,
          height: centerWrapperSize,
        },
        cardAnimStyle,
      ]}
    >
      <Pressable
        onPress={() => onPress(staticProgress)}
        accessibilityRole="button"
        accessibilityLabel={universe.title}
        style={[styles.orbitalPressable, { width: hitSize, height: hitSize }]}
      >
        <Animated.View pointerEvents="none" style={islandAnimStyle}>
          <UniverseIsland
            universe={universe}
            imageSize={centerImageSize}
            wrapperSize={centerWrapperSize}
            imageOpacity={1}
          />
        </Animated.View>
      </Pressable>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.orbitalTitleAnchor,
          { width: Math.max(460, centerWrapperSize) },
          titleAnimStyle,
        ]}
      >
        <ArchedTitle text={universe.title} color={universe.titleColor} fontSize={titleFontSize} />
      </Animated.View>
    </Animated.View>
  );
}

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { enabled, toggle } = useSound();
  const fridgeItems = useFridgeArtworks();

  const total = UNIVERSE_LIST.length;
  const [activeStep, setActiveStep] = useState(0);
  const [parentOpen, setParentOpen] = useState(false);
  const [premiumTitle, setPremiumTitle] = useState<string | null>(null);
  const [premiumOpen, setPremiumOpen] = useState(false);

  const stepRef = useRef(0);
  const dragBaseRef = useRef(0);
  const carouselPos = useSharedValue(0);
  const floatY = useSharedValue(-6);

  useEffect(() => {
    floatY.value = -6;
    floatY.value = withRepeat(
      withSequence(
        withTiming(6, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        withTiming(-6, { duration: 1400, easing: Easing.inOut(Easing.sin) })
      ),
      -1
    );
  }, [floatY]);

  const activeIndex = ((activeStep % total) + total) % total;

  const compact = height < 520;
  const large = height >= 820;

  const centerImageSize = Math.round(Math.max(264, Math.min(704, height * 0.77, width * 0.407)));
  const centerWrapperSize = centerImageSize + 16;
  const sideImageSize = Math.round(Math.max(160, Math.min(385, centerImageSize * 0.56)));
  const sideWrapperSize = sideImageSize + 12;
  const sideRatio = sideImageSize / centerImageSize;
  const glowSize = Math.round(centerImageSize * 1.15);

  const arrowSize = compact ? 46 : large ? 64 : 56;
  const arrowEdgeOffset = Math.max(insets.left, insets.right) + (compact ? 16 : 28);
  const arrowInnerX = arrowEdgeOffset + arrowSize;
  const heroPaintedLeftX = width / 2 - centerImageSize * 0.34;
  const sideCenterX = (arrowInnerX + heroPaintedLeftX) / 2;
  const sideOffset = Math.max(arrowInnerX + 10, Math.round(sideCenterX - sideWrapperSize / 2));
  const sideDistance = Math.max(200, Math.round(width / 2 - (sideOffset + sideWrapperSize / 2)));

  const orbitTopY = Math.round(centerImageSize * 0.385);
  const titleFontSize = compact ? 28 : large ? 44 : 38;
  const belowOverlap = -Math.round(centerImageSize * 0.145);

  const dragSpanRef = useRef(sideDistance);
  dragSpanRef.current = Math.max(180, sideDistance);

  const commitStep = useCallback(
    (nextStep: number, playTap = true) => {
      if (playTap) {
        tap();
      }
      stepRef.current = nextStep;
      setActiveStep(nextStep);
      carouselPos.value = withSpring(nextStep, SPRING_CFG);
    },
    [carouselPos]
  );

  const goPrev = useCallback(() => {
    commitStep(stepRef.current - 1, true);
  }, [commitStep]);

  const goNext = useCallback(() => {
    commitStep(stepRef.current + 1, true);
  }, [commitStep]);

  const goTo = useCallback(
    (targetIdx: number) => {
      const currentMod = ((stepRef.current % total) + total) % total;
      let diff = targetIdx - currentMod;
      if (diff > total / 2) diff -= total;
      if (diff < -total / 2) diff += total;
      if (diff !== 0) {
        commitStep(stepRef.current + diff, true);
      }
    },
    [commitStep, total]
  );

  const stagePanResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => {
          dragBaseRef.current = carouselPos.value;
        },
        onPanResponderMove: (_, g) => {
          carouselPos.value = dragBaseRef.current - g.dx / dragSpanRef.current;
        },
        onPanResponderRelease: (_, g) => {
          const delta = -g.dx / dragSpanRef.current;
          let target = Math.round(dragBaseRef.current + delta);
          if (target === stepRef.current) {
            if (g.dx < -35 || g.vx < -0.35) target = stepRef.current + 1;
            else if (g.dx > 35 || g.vx > 0.35) target = stepRef.current - 1;
          }
          commitStep(target, target !== stepRef.current);
        },
        onPanResponderTerminate: () => {
          commitStep(stepRef.current, false);
        },
      }),
    [carouselPos, commitStep]
  );

  const openUniverse = useCallback(
    (u: UniverseDef) => {
      tap();
      if (u.locked) {
        setPremiumTitle(u.title);
        setPremiumOpen(true);
        return;
      }
      if (u.id === 'magic') {
        router.push('/magic');
        return;
      }
      router.push({ pathname: '/gallery', params: { tab: u.id } });
    },
    [router]
  );

  const activeUniverse = UNIVERSE_LIST[activeIndex] ?? UNIVERSE_LIST[0];

  return (
    <SkyCloudBackground>
      {/* Üst Bar */}
      <View
        style={[
          styles.topBar,
          {
            top: insets.top + (compact ? 8 : 12),
            left: insets.left + 16,
            right: insets.right + 16,
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.topLeftGroup}>
          <CloudParentButton compact={compact} onPress={() => setParentOpen(true)} />
          <ToyButton
            color={enabled ? COLORS.skyDark : '#94A3B8'}
            round
            height={compact ? 42 : 50}
            depth={4}
            onPress={toggle}
            accessibilityLabel={enabled ? 'Sesi kapat' : 'Sesi aç'}
          >
            <Ionicons name={enabled ? 'volume-high' : 'volume-mute'} size={compact ? 20 : 25} color="#fff" />
          </ToyButton>
        </View>

        <ToyButton
          color="#2ECC71"
          height={compact ? 46 : 56}
          depth={6}
          radius={30}
          onPress={() => {
            setPremiumTitle(null);
            setPremiumOpen(true);
          }}
          accessibilityLabel="Tümünün Kilidini Aç"
        >
          <Text style={{ fontSize: compact ? 18 : 24 }}>👑</Text>
          <Text style={[styles.unlockText, compact && { fontSize: 15 }]}>Tümünün Kilidini Aç</Text>
        </ToyButton>
      </View>

      {/* Orta: Sonsuz Döngü Evrenler Sahnesi + Yörüngesel Başlıklar (< [Sol] [Merkez + Glow] [Sağ] >) + Rozet & Noktalar */}
      <View style={styles.carouselStage} {...stagePanResponder.panHandlers}>
        <View style={[styles.stageRow, { height: centerWrapperSize + 12 }]}>
          <HeroGlow size={glowSize} />

          {UNIVERSE_LIST.map((u, idx) => (
            <OrbitalUniverseCard
              key={u.id}
              universe={u}
              index={idx}
              total={total}
              activeIndex={activeIndex}
              carouselPos={carouselPos}
              floatY={floatY}
              centerImageSize={centerImageSize}
              centerWrapperSize={centerWrapperSize}
              sideRatio={sideRatio}
              sideDistance={sideDistance}
              orbitTopY={orbitTopY}
              titleFontSize={titleFontSize}
              onPress={(progress) => {
                if (progress === 0) {
                  openUniverse(u);
                } else if (progress < 0) {
                  goPrev();
                } else {
                  goNext();
                }
              }}
            />
          ))}

          {/* Dış Sol Yön Oku (<) */}
          <View style={[styles.edgeArrowSlot, { left: arrowEdgeOffset, marginTop: -arrowSize / 2 }]}>
            <SoftNavArrow direction="back" size={arrowSize} onPress={goPrev} />
          </View>

          {/* Dış Sağ Yön Oku (>) */}
          <View style={[styles.edgeArrowSlot, { right: arrowEdgeOffset, marginTop: -arrowSize / 2 }]}>
            <SoftNavArrow direction="forward" size={arrowSize} onPress={goNext} />
          </View>
        </View>

        {/* Aktif Evren Altı: Geniş Yeşil/Kilit Hap Rozeti + Minik Ortalanmış Sayfa Noktaları */}
        <View style={[styles.belowIslandWrap, { marginTop: belowOverlap }]}>
          <Pressable
            onPress={() => openUniverse(activeUniverse)}
            accessibilityRole="button"
            accessibilityLabel={activeUniverse.statusLabel}
            style={({ pressed }) => [
              styles.statusPill,
              compact && styles.statusPillCompact,
              large && styles.statusPillLarge,
              activeUniverse.locked ? styles.statusPillLocked : styles.statusPillFree,
              pressed && styles.statusPillPressed,
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                compact && { fontSize: 14 },
                large && { fontSize: 20 },
                activeUniverse.locked && styles.statusPillLockedText,
              ]}
            >
              {activeUniverse.statusLabel}
            </Text>
          </Pressable>

          <View style={styles.dotsRow}>
            {UNIVERSE_LIST.map((u, idx) => {
              const on = idx === activeIndex;
              return (
                <Pressable key={u.id} onPress={() => goTo(idx)} hitSlop={6} accessibilityRole="button" accessibilityLabel={u.title}>
                  <View style={[styles.dot, on && styles.dotActive]} />
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* Alt Bar: Sol Alt (Buzdolabı Sergim) & Sağ Alt (Sihirli Kazı-Kazan Hızlı Erişim) */}
      <View
        style={[
          styles.bottomBar,
          {
            bottom: insets.bottom + (compact ? 8 : 14),
            left: insets.left + 16,
            right: insets.right + 16,
          },
        ]}
        pointerEvents="box-none"
      >
        <ToyButton
          color="#FFFFFF"
          height={compact ? 50 : 62}
          depth={6}
          radius={26}
          onPress={() => router.push({ pathname: '/gallery', params: { tab: 'fridge' } })}
          accessibilityLabel="Buzdolabı Sergim"
        >
          <FridgeMiniIcon size={compact ? 28 : 36} />
          <View>
            <Text style={[styles.fridgeText, compact && { fontSize: 13.5, lineHeight: 16 }]}>Buzdolabı</Text>
            <Text style={[styles.fridgeText, compact && { fontSize: 13.5, lineHeight: 16 }]}>
              Sergim{fridgeItems.length ? ` (${fridgeItems.length})` : ''}
            </Text>
          </View>
        </ToyButton>

        <MagicQuickCard compact={compact} onPress={() => router.push({ pathname: '/magic', params: { quick: '1' } })} />
      </View>

      <ParentModal visible={parentOpen} onClose={() => setParentOpen(false)} />
      <PremiumModal visible={premiumOpen} onClose={() => setPremiumOpen(false)} highlightTitle={premiumTitle} />
    </SkyCloudBackground>
  );
}

const styles = StyleSheet.create({
  topBar: {
    position: 'absolute',
    zIndex: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cloudLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  cloudText: {
    fontFamily: FONT.bold,
    fontSize: 15,
    color: COLORS.ink,
  },
  unlockText: {
    fontFamily: FONT.bold,
    fontSize: 19,
    color: '#FFFFFF',
  },
  carouselStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageRow: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  heroGlowWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  orbitalCard: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  orbitalPressable: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  orbitalTitleAnchor: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 25,
  },
  edgeArrowSlot: {
    position: 'absolute',
    top: '50%',
    zIndex: 30,
  },
  softArrowCircle: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: '#CBE6FA',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1E293B',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  belowIslandWrap: {
    alignItems: 'center',
    gap: 8,
    zIndex: 22,
  },
  statusPill: {
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 999,
    borderWidth: 2.5,
    borderBottomWidth: 5,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  statusPillCompact: {
    paddingVertical: 6,
    paddingHorizontal: 20,
    borderBottomWidth: 4,
  },
  statusPillLarge: {
    paddingVertical: 12,
    paddingHorizontal: 34,
  },
  statusPillPressed: {
    transform: [{ translateY: 2 }],
  },
  statusPillFree: {
    backgroundColor: '#22C55E',
    borderColor: '#15803D',
  },
  statusPillLocked: {
    backgroundColor: '#FFB800',
    borderColor: '#3B2E5A',
  },
  statusPillText: {
    fontFamily: FONT.bold,
    fontSize: 18,
    color: '#FFFFFF',
  },
  statusPillLockedText: {
    color: '#261B47',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderWidth: 1,
    borderColor: 'rgba(59,46,90,0.28)',
  },
  dotActive: {
    width: 20,
    backgroundColor: '#FFD23F',
    borderWidth: 1.5,
    borderColor: COLORS.ink,
  },
  bottomBar: {
    position: 'absolute',
    zIndex: 25,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  fridgeText: {
    fontFamily: FONT.bold,
    fontSize: 16,
    color: COLORS.ink,
    lineHeight: 19,
  },
  magicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#9333EA',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 26,
    borderWidth: 3,
    borderBottomWidth: 7,
    borderColor: '#FFD23F',
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  magicCardCompact: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 22,
  },
  magicSparkleTop: {
    position: 'absolute',
    top: -10,
    right: -6,
  },
  magicTitle: {
    fontFamily: FONT.bold,
    fontSize: 16,
    color: '#FFF9C4',
    lineHeight: 19,
  },
});
