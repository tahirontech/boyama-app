import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  type SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { ParentModal, PremiumModal } from '../src/components/HomeModals';
import { ToyButton } from '../src/components/ToyButton';
import { ArchedTitle, DriftingSkyBackground, UNIVERSE_LIST, type UniverseDef, UniverseIsland } from '../src/components/UniverseIsland';
import { tap } from '../src/lib/feedback';
import { useFridgeArtworks } from '../src/lib/fridge';
import { useSound } from '../src/lib/sound';
import { COLORS, FONT } from '../src/theme';

/** Sol üst: Bulut şeklinde "Ebeveynler İçin" butonu */
function CloudParentButton({ compact, onPress }: { compact: boolean; onPress: () => void }) {
  const s = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const w = compact ? 186 : 216;
  const h = compact ? 58 : 66;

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
          <Text style={[styles.cloudText, compact && { fontSize: 13.5 }]}>Ebeveynler İçin</Text>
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
        <Text style={{ fontSize: compact ? 24 : 30 }}>☁️</Text>
        <View>
          <Text style={[styles.magicTitle, compact && { fontSize: 14 }]}>Sihirli</Text>
          <Text style={[styles.magicTitle, compact && { fontSize: 14 }]}>Kazı-Kazan</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

/** Karusel içindeki tek bir evren adası: ortadayken %100, yanlarda %75 ölçek */
function CarouselCard({
  universe,
  index,
  itemWidth,
  islandHeight,
  scrollX,
  onPress,
}: {
  universe: UniverseDef;
  index: number;
  itemWidth: number;
  islandHeight: number;
  scrollX: SharedValue<number>;
  onPress: () => void;
}) {
  const press = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => {
    const center = index * itemWidth;
    const input = [center - itemWidth, center, center + itemWidth];
    const scale = interpolate(scrollX.value, input, [0.75, 1.0, 0.75], Extrapolation.CLAMP);
    const translateY = interpolate(scrollX.value, input, [18, 0, 18], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, input, [0.88, 1, 0.88], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [{ translateY }, { scale: scale * press.value }],
    };
  });

  return (
    <View style={{ width: itemWidth, alignItems: 'center', justifyContent: 'center' }}>
      <Pressable
        onPressIn={() => (press.value = withSpring(0.94, { damping: 14 }))}
        onPressOut={() => (press.value = withSpring(1, { damping: 7, stiffness: 260 }))}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={universe.title}
      >
        <Animated.View style={[{ alignItems: 'center' }, animStyle]}>
          <UniverseIsland universe={universe} width={itemWidth - 10} height={islandHeight} />
          {universe.badge && (
            <View style={[styles.freeBadge, universe.id === 'magic' && { backgroundColor: '#9333EA' }]}>
              <Text style={styles.freeBadgeText}>{universe.badge}</Text>
            </View>
          )}
        </Animated.View>
      </Pressable>
    </View>
  );
}

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { enabled, toggle } = useSound();
  const fridgeItems = useFridgeArtworks();

  const [activeIndex, setActiveIndex] = useState(0);
  const [parentOpen, setParentOpen] = useState(false);
  const [premiumTitle, setPremiumTitle] = useState<string | null>(null);
  const [premiumOpen, setPremiumOpen] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useSharedValue(0);

  const compact = height < 520;
  const itemWidth = Math.min(390, Math.max(220, Math.round(width * 0.34)));
  const sidePad = Math.max(0, (width - itemWidth) / 2);
  const islandHeight = Math.min(275, Math.max(150, height - (compact ? 150 : 220)));

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x;
      const idx = Math.max(0, Math.min(UNIVERSE_LIST.length - 1, Math.round(e.contentOffset.x / itemWidth)));
      runOnJS(setActiveIndex)(idx);
    },
  });

  const scrollToIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(UNIVERSE_LIST.length - 1, idx));
    scrollRef.current?.scrollTo({ x: clamped * itemWidth, animated: true });
    setActiveIndex(clamped);
  };

  const openUniverse = (u: UniverseDef, index: number) => {
    tap();
    // Yanlardaki adalardan birine tıklandıysa önce ortaya kaydır
    if (index !== activeIndex) {
      scrollToIndex(index);
      return;
    }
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
  };

  const activeUniverse = UNIVERSE_LIST[activeIndex] ?? UNIVERSE_LIST[0];

  return (
    <DriftingSkyBackground>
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
            height={compact ? 44 : 50}
            depth={4}
            onPress={toggle}
            accessibilityLabel={enabled ? 'Sesi kapat' : 'Sesi aç'}
          >
            <Ionicons name={enabled ? 'volume-high' : 'volume-mute'} size={compact ? 22 : 26} color="#fff" />
          </ToyButton>
        </View>

        <ToyButton
          color="#2ECC71"
          height={compact ? 48 : 56}
          depth={6}
          radius={30}
          onPress={() => {
            setPremiumTitle(null);
            setPremiumOpen(true);
          }}
          accessibilityLabel="Tümünün Kilidini Aç"
        >
          <Text style={{ fontSize: compact ? 20 : 24 }}>👑</Text>
          <Text style={[styles.unlockText, compact && { fontSize: 16 }]}>Tümünün Kilidini Aç</Text>
        </ToyButton>
      </View>

      {/* Orta: Aktif Evren Başlığı + Yatay Kaydırılabilir Evrenler Karuseli */}
      <View style={[styles.carouselStage, { paddingTop: compact ? 52 : 68, paddingBottom: compact ? 42 : 58 }]}>
        <Animated.View key={activeUniverse.id} entering={ZoomIn.springify()} style={styles.titleWrap}>
          <ArchedTitle
            text={activeUniverse.title}
            color={activeUniverse.titleColor}
            fontSize={compact ? 28 : 42}
          />
        </Animated.View>

        <View style={styles.carouselRow}>
          <Animated.ScrollView
            ref={scrollRef as React.RefObject<Animated.ScrollView>}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={itemWidth}
            decelerationRate="fast"
            disableIntervalMomentum
            onScroll={onScroll}
            scrollEventThrottle={16}
            contentContainerStyle={{ paddingHorizontal: sidePad, alignItems: 'center' }}
          >
            {UNIVERSE_LIST.map((u, idx) => (
              <CarouselCard
                key={u.id}
                universe={u}
                index={idx}
                itemWidth={itemWidth}
                islandHeight={islandHeight}
                scrollX={scrollX}
                onPress={() => openUniverse(u, idx)}
              />
            ))}
          </Animated.ScrollView>

          {activeIndex > 0 && (
            <View style={[styles.navArrow, { left: insets.left + 12 }]}>
              <ToyButton color="#FFFFFF" round height={compact ? 44 : 52} depth={4} onPress={() => scrollToIndex(activeIndex - 1)} accessibilityLabel="Önceki evren">
                <Ionicons name="chevron-back" size={28} color={COLORS.ink} />
              </ToyButton>
            </View>
          )}
          {activeIndex < UNIVERSE_LIST.length - 1 && (
            <View style={[styles.navArrow, { right: insets.right + 12 }]}>
              <ToyButton color="#FFFFFF" round height={compact ? 44 : 52} depth={4} onPress={() => scrollToIndex(activeIndex + 1)} accessibilityLabel="Sonraki evren">
                <Ionicons name="chevron-forward" size={28} color={COLORS.ink} />
              </ToyButton>
            </View>
          )}
        </View>

        {/* Sayfa Noktaları */}
        <View style={styles.dotsRow}>
          {UNIVERSE_LIST.map((u, idx) => {
            const on = idx === activeIndex;
            return (
              <Pressable key={u.id} onPress={() => scrollToIndex(idx)} hitSlop={6} accessibilityRole="button" accessibilityLabel={u.title}>
                <View style={[styles.dot, on && styles.dotActive]} />
              </Pressable>
            );
          })}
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
          height={compact ? 52 : 62}
          depth={6}
          radius={26}
          onPress={() => router.push({ pathname: '/gallery', params: { tab: 'fridge' } })}
          accessibilityLabel="Buzdolabı Sergim"
        >
          <FridgeMiniIcon size={compact ? 30 : 36} />
          <View>
            <Text style={[styles.fridgeText, compact && { fontSize: 14 }]}>Buzdolabı</Text>
            <Text style={[styles.fridgeText, compact && { fontSize: 14 }]}>
              Sergim{fridgeItems.length ? ` (${fridgeItems.length})` : ''}
            </Text>
          </View>
        </ToyButton>

        <MagicQuickCard compact={compact} onPress={() => router.push({ pathname: '/magic', params: { quick: '1' } })} />
      </View>

      <ParentModal visible={parentOpen} onClose={() => setParentOpen(false)} />
      <PremiumModal visible={premiumOpen} onClose={() => setPremiumOpen(false)} highlightTitle={premiumTitle} />
    </DriftingSkyBackground>
  );
}

const styles = StyleSheet.create({
  topBar: {
    position: 'absolute',
    zIndex: 20,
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
  titleWrap: {
    marginBottom: 4,
    zIndex: 5,
  },
  carouselRow: {
    width: '100%',
    justifyContent: 'center',
  },
  navArrow: {
    position: 'absolute',
    top: '42%',
    zIndex: 10,
  },
  freeBadge: {
    marginTop: -12,
    backgroundColor: '#2ECC71',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  freeBadgeText: {
    fontFamily: FONT.bold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
  dotActive: {
    width: 24,
    backgroundColor: '#FFD23F',
    borderWidth: 1.5,
    borderColor: COLORS.ink,
  },
  bottomBar: {
    position: 'absolute',
    zIndex: 20,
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
