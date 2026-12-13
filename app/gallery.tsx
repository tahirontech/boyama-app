import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeInUp,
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
import { useSavedDrawings } from '../src/lib/artworkStore';
import { tap } from '../src/lib/feedback';
import { COLORS, FONT, shade } from '../src/theme';

type Filter = 'all' | DrawingCategory;

const VALID_TABS: ReadonlySet<string> = new Set(['all', 'animals', 'food', 'objects']);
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
  savedPreviewUri,
  onPress,
}: {
  item: Drawing;
  index: number;
  size: number;
  savedPreviewUri?: string;
  onPress: () => void;
}) {
  const s = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const previewW = Math.max(80, Math.round(size - 48));
  const previewH = Math.round(size * 0.68);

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
          {savedPreviewUri ? (
            <>
              <View style={{ width: previewW, height: previewH, alignItems: 'center', justifyContent: 'center' }}>
                <Image
                  source={{ uri: savedPreviewUri }}
                  style={{ width: previewW, height: previewH, borderRadius: 14 }}
                  resizeMode="contain"
                />
              </View>
              <View style={styles.completedBadge} pointerEvents="none">
                <Ionicons name="checkmark" size={18} color="#FFFFFF" />
              </View>
            </>
          ) : (
            <View style={{ height: previewH }}>
              <DrawingPreview drawing={item} />
            </View>
          )}
          <Text style={styles.cardTitle}>{item.name}</Text>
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
  const { width } = useWindowDimensions();
  const savedMap = useSavedDrawings();
  const [filter, setFilter] = useState<Filter>(() => toFilter(params.tab));

  useEffect(() => {
    if (params.tab) {
      setFilter(toFilter(params.tab));
    }
  }, [params.tab]);

  const available = useMemo(() => new Set(drawings.map((d) => d.category)), []);
  const filters = useMemo(
    () => BASE_FILTERS.filter((f) => f.id === 'all' || available.has(f.id as DrawingCategory)),
    [available]
  );

  const list = filter === 'all' ? drawings : drawings.filter((d) => d.category === filter);

  const pad = 16;
  const cols = width >= 1000 ? 4 : width >= 650 ? 3 : 2;
  const cardSize = Math.floor((width - insets.left - insets.right - pad * 2) / cols);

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
          onPress={() => router.replace('/')}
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
            savedPreviewUri={savedMap[item.id]?.previewUri}
            onPress={() => router.push({ pathname: '/paint/[id]', params: { id: item.id } })}
          />
        )}
      />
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
    position: 'relative',
  },
  completedBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#22C55E',
    borderWidth: 2.5,
    borderBottomWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
    zIndex: 5,
  },
  cardTitle: { fontFamily: FONT.bold, fontSize: 26, color: COLORS.ink, textAlign: 'center', marginTop: 6 },
});
