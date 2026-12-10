import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInUp, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { drawings } from '../src/assets/drawings';
import type { Drawing, DrawingCategory } from '../src/assets/drawings/types';
import { DrawingPreview } from '../src/components/DrawingPreview';
import { FunBackground } from '../src/components/FunBackground';
import { ToyButton } from '../src/components/ToyButton';
import { tap } from '../src/lib/feedback';
import { COLORS, FONT, shade } from '../src/theme';

type Filter = 'all' | DrawingCategory;

const FILTERS: { id: Filter; label: string; icon: string; color: string }[] = [
  { id: 'all', label: 'Tümü', icon: '🌈', color: COLORS.purple },
  { id: 'animals', label: 'Hayvanlar', icon: '🐾', color: COLORS.orange },
  { id: 'food', label: 'Yiyecekler', icon: '🍓', color: COLORS.pink },
  { id: 'objects', label: 'Nesneler', icon: '🧸', color: COLORS.skyDark },
];

function Card({ item, index, size, onPress }: { item: Drawing; index: number; size: number; onPress: () => void }) {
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

export default function Gallery() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [filter, setFilter] = useState<Filter>('all');

  const available = useMemo(() => new Set(drawings.map((d) => d.category)), []);
  const filters = FILTERS.filter((f) => f.id === 'all' || available.has(f.id as DrawingCategory));
  const list = filter === 'all' ? drawings : drawings.filter((d) => d.category === filter);

  const pad = 16;
  const cols = width >= 1000 ? 4 : width >= 650 ? 3 : 2;
  const cardSize = Math.floor((width - insets.left - insets.right - pad * 2) / cols);

  return (
    <FunBackground>
      <View style={[styles.header, { paddingTop: insets.top + 10, paddingLeft: insets.left + pad, paddingRight: insets.right + pad }]}>
        <ToyButton color={COLORS.red} round height={60} onPress={() => router.back()} accessibilityLabel="Geri">
          <Ionicons name="arrow-back" size={30} color="#fff" />
        </ToyButton>
        <View style={styles.filters}>
          {filters.map((f) => {
            const on = filter === f.id;
            return (
              <ToyButton key={f.id} color={on ? f.color : '#FFFFFF'} height={54} depth={5} onPress={() => setFilter(f.id)} accessibilityLabel={f.label}>
                <Text style={{ fontSize: 22 }}>{f.icon}</Text>
                <Text style={[styles.filterText, { color: on ? '#fff' : shade(f.color, 0.1) }]}>{f.label}</Text>
              </ToyButton>
            );
          })}
        </View>
      </View>

      <FlatList
        key={`${cols}-${filter}`}
        data={list}
        numColumns={cols}
        keyExtractor={(d) => d.id}
        contentContainerStyle={{ padding: pad / 2, paddingLeft: insets.left + pad / 2, paddingRight: insets.right + pad / 2, paddingBottom: insets.bottom + 24 }}
        renderItem={({ item, index }) => (
          <Card item={item} index={index} size={cardSize - 0} onPress={() => router.push({ pathname: '/paint/[id]', params: { id: item.id } })} />
        )}
      />
    </FunBackground>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 10 },
  filters: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  filterText: { fontFamily: FONT.bold, fontSize: 20 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 28,
    padding: 14,
    borderBottomWidth: 6,
    borderColor: '#DCE6EE',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  cardTitle: { fontFamily: FONT.bold, fontSize: 26, color: COLORS.ink, textAlign: 'center', marginTop: 6 },
});
