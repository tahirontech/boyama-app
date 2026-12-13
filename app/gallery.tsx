import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeInUp,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { drawings } from '../src/assets/drawings';
import type { Drawing, DrawingCategory } from '../src/assets/drawings/types';
import { DrawingPreview } from '../src/components/DrawingPreview';
import { SkyCloudBackground } from '../src/components/SkyCloudBackground';
import { ToyButton } from '../src/components/ToyButton';
import { tap } from '../src/lib/feedback';
import {
  consumePendingFridgeFocus,
  FridgeArtwork,
  removeFridgeArtwork,
  useFridgeArtworks,
} from '../src/lib/fridge';
import { COLORS, FONT, shade } from '../src/theme';

type Filter = 'all' | DrawingCategory | 'fridge';

const VALID_TABS: ReadonlySet<string> = new Set(['all', 'animals', 'food', 'objects', 'fridge']);
const toFilter = (v?: string): Filter => (v && VALID_TABS.has(v) ? (v as Filter) : 'all');

const BASE_FILTERS: { id: Filter; label: string; icon: string; color: string }[] = [
  { id: 'all', label: 'Tümü', icon: '🌈', color: COLORS.purple },
  { id: 'animals', label: 'Hayvanlar', icon: '🐾', color: COLORS.orange },
  { id: 'food', label: 'Yiyecekler', icon: '🍓', color: COLORS.pink },
  { id: 'objects', label: 'Nesneler', icon: '🧸', color: COLORS.skyDark },
];

function DrawingCard({
  item,
  index,
  size,
  onPress,
}: {
  item: Drawing;
  index: number;
  size: number;
  onPress: () => void;
}) {
  const s = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View entering={FadeInUp.delay(index * 70).springify()} style={{ width: size, padding: 10 }}>
      <Pressable
        onPressIn={() => (s.value = withSpring(0.94, { damping: 15 }))}
        onPressOut={() => (s.value = withSpring(1, { damping: 6, stiffness: 250 }))}
        onPress={() => {
          tap();
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={item.name}
      >
        <Animated.View style={[styles.card, st]}>
          <View style={{ height: size * 0.68 }}>
            <DrawingPreview drawing={item} />
          </View>
          <Text style={styles.cardTitle}>{item.name}</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

function FridgeCard({
  item,
  index,
  size,
  onPress,
  onDelete,
}: {
  item: FridgeArtwork;
  index: number;
  size: number;
  onPress: () => void;
  onDelete: () => void;
}) {
  const s = useSharedValue(1);
  const st = useAnimatedStyle(() => ({
    transform: [{ scale: s.value }, { rotate: `${item.tiltDeg}deg` }],
  }));
  return (
    <Animated.View entering={FadeInUp.delay(index * 70).springify()} style={{ width: size, padding: 12 }}>
      <Pressable
        onPressIn={() => (s.value = withSpring(0.95, { damping: 15 }))}
        onPressOut={() => (s.value = withSpring(1, { damping: 7, stiffness: 240 }))}
        onPress={() => {
          tap();
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={`${item.name} eseri`}
      >
        <Animated.View style={[styles.fridgeCard, st]}>
          {/* 3D Yuvarlak Buzdolabı Mıknatısı */}
          <View
            style={[
              styles.magnet,
              {
                backgroundColor: item.magnetColor,
                borderColor: shade(item.magnetColor, 0.3),
              },
            ]}
          >
            <View style={styles.magnetShine} />
          </View>
          <View style={{ height: size * 0.64, marginTop: 6 }}>
            <Image source={{ uri: item.dataUri }} style={styles.fridgeImage} resizeMode="contain" />
          </View>
          <View style={styles.fridgeFooter}>
            <Text style={styles.fridgeTitle} numberOfLines={1}>
              {item.name}
            </Text>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                tap();
                onDelete();
              }}
              hitSlop={8}
              style={styles.deleteBtn}
              accessibilityRole="button"
              accessibilityLabel="Sil"
            >
              <Ionicons name="trash-outline" size={20} color="#FF5A5F" />
            </Pressable>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

function MagicSurpriseButton({ onPress }: { onPress: () => void }) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.045, { duration: 750, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 750, easing: Easing.inOut(Easing.sin) })
      ),
      -1
    );
  }, [pulse]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  return (
    <Animated.View style={st}>
      <ToyButton color="#FFB800" height={54} depth={6} radius={27} onPress={onPress} accessibilityLabel="Sihirli Sürpriz">
        <Text style={{ fontSize: 22 }}>✨</Text>
        <Text style={[styles.filterText, { color: COLORS.ink }]}>Sihirli Sürpriz</Text>
      </ToyButton>
    </Animated.View>
  );
}

export default function Gallery() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const fridgeItems = useFridgeArtworks();
  const [filter, setFilter] = useState<Filter>(() => toFilter(params.tab));
  const [previewArt, setPreviewArt] = useState<FridgeArtwork | null>(null);

  useEffect(() => {
    if (params.tab) {
      setFilter(toFilter(params.tab));
    }
  }, [params.tab]);

  useFocusEffect(
    useCallback(() => {
      if (consumePendingFridgeFocus()) {
        setFilter('fridge');
      }
    }, [])
  );

  const available = useMemo(() => new Set(drawings.map((d) => d.category)), []);
  const filters = useMemo(
    () => [
      ...BASE_FILTERS.filter((f) => f.id === 'all' || available.has(f.id as DrawingCategory)),
      {
        id: 'fridge' as Filter,
        label: fridgeItems.length ? `Buzdolabım (${fridgeItems.length})` : 'Buzdolabım',
        icon: '🧲',
        color: COLORS.green,
      },
    ],
    [available, fridgeItems.length]
  );

  const list = filter === 'all' ? drawings : drawings.filter((d) => d.category === filter);

  const pad = 16;
  const cols = width >= 1000 ? 4 : width >= 650 ? 3 : 2;
  const cardSize = Math.floor((width - insets.left - insets.right - pad * 2) / cols);

  const downloadFridgeItem = (art: FridgeArtwork) => {
    if (Platform.OS === 'web') {
      const a = document.createElement('a');
      a.href = art.dataUri;
      a.download = `${art.name}.png`;
      a.click();
    }
  };

  return (
    <SkyCloudBackground>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 10,
            paddingLeft: insets.left + pad,
            paddingRight: insets.right + pad,
          },
        ]}
      >
        <ToyButton
          color={COLORS.red}
          round
          height={60}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          accessibilityLabel="Geri"
        >
          <Ionicons name="arrow-back" size={30} color="#fff" />
        </ToyButton>
        <View style={styles.filters}>
          {filters.map((f) => {
            const on = filter === f.id;
            return (
              <ToyButton
                key={f.id}
                color={on ? f.color : '#FFFFFF'}
                height={54}
                depth={5}
                onPress={() => setFilter(f.id)}
                accessibilityLabel={f.label}
              >
                <Text style={{ fontSize: 22 }}>{f.icon}</Text>
                <Text style={[styles.filterText, { color: on ? '#fff' : shade(f.color, 0.1) }]}>{f.label}</Text>
              </ToyButton>
            );
          })}
          <MagicSurpriseButton onPress={() => router.push('/magic')} />
        </View>
      </View>

      {filter === 'fridge' ? (
        fridgeItems.length === 0 ? (
          <View style={[styles.emptyFridge, styles.listLayer]}>
            <Text style={{ fontSize: 68 }}>🧲🎨</Text>
            <Text style={styles.emptyTitle}>Buzdolabı henüz boş!</Text>
            <Text style={styles.emptySub}>Bir resmi boyayıp yeşil tike basarak buraya asabilirsin.</Text>
            <ToyButton color={COLORS.orange} height={60} radius={32} onPress={() => setFilter('all')}>
              <Ionicons name="color-palette" size={26} color="#fff" />
              <Text style={styles.emptyBtnText}>Resim Seç</Text>
            </ToyButton>
          </View>
        ) : (
          <FlatList
            key={`fridge-${cols}`}
            data={fridgeItems}
            numColumns={cols}
            keyExtractor={(a) => a.id}
            style={styles.listLayer}
            contentContainerStyle={{
              padding: pad / 2,
              paddingLeft: insets.left + pad / 2,
              paddingRight: insets.right + pad / 2,
              paddingBottom: insets.bottom + 24,
            }}
            renderItem={({ item, index }) => (
              <FridgeCard
                item={item}
                index={index}
                size={cardSize}
                onPress={() => setPreviewArt(item)}
                onDelete={() => removeFridgeArtwork(item.id)}
              />
            )}
          />
        )
      ) : (
        <FlatList
          key={`${cols}-${filter}`}
          data={list}
          numColumns={cols}
          keyExtractor={(d) => d.id}
          style={styles.listLayer}
          contentContainerStyle={{
            padding: pad / 2,
            paddingLeft: insets.left + pad / 2,
            paddingRight: insets.right + pad / 2,
            paddingBottom: insets.bottom + 24,
          }}
          renderItem={({ item, index }) => (
            <DrawingCard
              item={item}
              index={index}
              size={cardSize}
              onPress={() => router.push({ pathname: '/paint/[id]', params: { id: item.id } })}
            />
          )}
        />
      )}

      {/* Buzdolabındaki Eseri Büyük İnceleme Penceresi */}
      <Modal
        transparent
        visible={Boolean(previewArt)}
        animationType="fade"
        onRequestClose={() => setPreviewArt(null)}
        supportedOrientations={['landscape']}
      >
        <Pressable style={styles.previewBackdrop} onPress={() => setPreviewArt(null)}>
          {previewArt && (
            <Animated.View
              entering={ZoomIn.springify()}
              style={[
                styles.previewBox,
                {
                  width: Math.min(width - 80, Math.round((height - 140) * 1.4)),
                  height: height - 110,
                },
              ]}
            >
              <View
                style={[
                  styles.magnetLarge,
                  {
                    backgroundColor: previewArt.magnetColor,
                    borderColor: shade(previewArt.magnetColor, 0.3),
                  },
                ]}
              >
                <View style={styles.magnetShine} />
              </View>
              <Image source={{ uri: previewArt.dataUri }} style={styles.fridgeImage} resizeMode="contain" />
              <View style={styles.previewActions}>
                <ToyButton
                  color={COLORS.orange}
                  height={54}
                  radius={28}
                  onPress={() => {
                    const drawingId = previewArt.drawingId;
                    setPreviewArt(null);
                    router.push({ pathname: '/paint/[id]', params: { id: drawingId } });
                  }}
                >
                  <Ionicons name="brush" size={22} color="#fff" />
                  <Text style={styles.emptyBtnText}>Yeniden Boya</Text>
                </ToyButton>
                {Platform.OS === 'web' && (
                  <ToyButton color={COLORS.skyDark} height={54} radius={28} onPress={() => downloadFridgeItem(previewArt)}>
                    <Ionicons name="download" size={22} color="#fff" />
                    <Text style={styles.emptyBtnText}>İndir</Text>
                  </ToyButton>
                )}
                <ToyButton color={COLORS.red} round height={54} onPress={() => setPreviewArt(null)}>
                  <Ionicons name="close" size={28} color="#fff" />
                </ToyButton>
              </View>
            </Animated.View>
          )}
        </Pressable>
      </Modal>
    </SkyCloudBackground>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 10, zIndex: 10 },
  listLayer: { flex: 1, zIndex: 5 },
  filters: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  filterText: { fontFamily: FONT.bold, fontSize: 20 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 28,
    padding: 14,
    borderWidth: 2.5,
    borderBottomWidth: 7,
    borderColor: '#CFE4F5',
    shadowColor: '#1E3A5F',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  cardTitle: { fontFamily: FONT.bold, fontSize: 26, color: COLORS.ink, textAlign: 'center', marginTop: 6 },
  fridgeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 12,
    paddingTop: 18,
    borderWidth: 3,
    borderBottomWidth: 7,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  magnet: {
    position: 'absolute',
    top: -13,
    alignSelf: 'center',
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderBottomWidth: 5,
    zIndex: 5,
  },
  magnetLarge: {
    position: 'absolute',
    top: -18,
    alignSelf: 'center',
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 3,
    borderBottomWidth: 7,
    zIndex: 5,
  },
  magnetShine: {
    position: 'absolute',
    top: 4,
    left: 5,
    width: 9,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
  fridgeImage: { flex: 1, width: '100%', height: '100%', borderRadius: 14 },
  fridgeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingHorizontal: 4,
  },
  fridgeTitle: { fontFamily: FONT.bold, fontSize: 22, color: COLORS.ink, flex: 1 },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFF1F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFridge: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  emptyTitle: { fontFamily: FONT.bold, fontSize: 30, color: COLORS.ink },
  emptySub: {
    fontFamily: FONT.medium,
    fontSize: 20,
    color: '#4B5563',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyBtnText: { fontFamily: FONT.bold, fontSize: 21, color: '#fff' },
  previewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(42, 28, 84, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  previewBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    padding: 18,
    paddingTop: 24,
    borderWidth: 4,
    borderBottomWidth: 10,
    borderColor: '#FFD23F',
    gap: 12,
  },
  previewActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
});
