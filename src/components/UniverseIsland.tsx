import React, { memo } from 'react';
import { Image, type ImageSourcePropType, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { FONT } from '../theme';

export type UniverseId = 'animals' | 'magic' | 'food' | 'transport' | 'dinos' | 'space';

export interface UniverseDef {
  id: UniverseId;
  title: string;
  titleColor: string;
  image: ImageSourcePropType;
  statusLabel: string;
  locked: boolean;
}

export const UNIVERSE_LIST: UniverseDef[] = [
  {
    id: 'animals',
    title: 'Hayvanlar',
    titleColor: '#FFE033',
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    image: require('../../assets/universes/animals.png'),
    statusLabel: 'Ücretsiz',
    locked: false,
  },
  {
    id: 'magic',
    title: '✨ Sihirli Kazı-Kazan',
    titleColor: '#FFE66D',
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    image: require('../../assets/universes/scratch.png'),
    statusLabel: '2 Ücretsiz',
    locked: false,
  },
  {
    id: 'food',
    title: 'Yiyecekler',
    titleColor: '#FF85C0',
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    image: require('../../assets/universes/food.png'),
    statusLabel: 'Ücretsiz',
    locked: false,
  },
  {
    id: 'transport',
    title: 'Ulaşım',
    titleColor: '#5CE1E6',
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    image: require('../../assets/universes/vehicles.png'),
    statusLabel: '🔒 Kilitli',
    locked: true,
  },
  {
    id: 'dinos',
    title: 'Dinozorlar',
    titleColor: '#BEF264',
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    image: require('../../assets/universes/dinosaurs.png'),
    statusLabel: '🔒 Kilitli',
    locked: true,
  },
  {
    id: 'space',
    title: 'Uzay & Canavarlar',
    titleColor: '#F0ABFC',
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    image: require('../../assets/universes/space.png'),
    statusLabel: '🔒 Kilitli',
    locked: true,
  },
];

const OUT = '#3B2E5A';

/** Kilitli evrenlerin tam ortasında duran şık altın asma kilit SVG'si */
function PadlockSvg({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Path
        d="M 20 27 V 18 C 20 8 44 8 44 18 V 27"
        fill="none"
        stroke="#94A3B8"
        strokeWidth={7.5}
        strokeLinecap="round"
      />
      <Path
        d="M 20 27 V 18 C 20 8 44 8 44 18 V 27"
        fill="none"
        stroke={OUT}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <Rect x="13" y="25" width="38" height="30" rx="9" fill="#FFB800" stroke={OUT} strokeWidth={3.5} />
      <Rect x="17" y="29" width="14" height="5" rx="2.5" fill="#FFF3B0" opacity={0.85} />
      <Circle cx="32" cy="38" r="4.2" fill={OUT} />
      <Path d="M 29.2 41 H 34.8 L 36.2 49 H 27.8 Z" fill={OUT} />
    </Svg>
  );
}

/** Tek bir evren adası kartı: sabit sayısal piksel boyutlu PNG görsel + kilitliyse tam ortada kilit rozeti. */
export const UniverseIsland = memo(function UniverseIsland({
  universe,
  imageSize,
  wrapperSize,
  imageOpacity = 1,
}: {
  universe: UniverseDef;
  imageSize: number;
  wrapperSize: number;
  imageOpacity?: number;
}) {
  const lockBoxSize = Math.round(imageSize * 0.26);

  return (
    <View
      pointerEvents="none"
      style={{
        width: wrapperSize,
        height: wrapperSize,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
      }}
    >
      <Image
        source={universe.image}
        resizeMode="contain"
        style={{
          width: imageSize,
          height: imageSize,
          opacity: imageOpacity,
          zIndex: 10,
        }}
      />
      {universe.locked && (
        <View style={styles.lockOverlay} pointerEvents="none">
          <View
            style={[
              styles.lockMedallion,
              {
                width: lockBoxSize,
                height: lockBoxSize,
                borderRadius: lockBoxSize / 2,
              },
            ]}
          >
            <PadlockSvg size={Math.round(lockBoxSize * 0.68)} />
          </View>
        </View>
      )}
    </View>
  );
});

/** Hafif kavisli, kalın koyu konturlu çocuk dostu evren başlığı. */
export const ArchedTitle = memo(function ArchedTitle({
  text,
  color,
  fontSize,
}: {
  text: string;
  color: string;
  fontSize: number;
}) {
  const chars = Array.from(text);
  const mid = (chars.length - 1) / 2;
  const maxMid = Math.max(1, mid);
  const o = Math.max(2.5, Number((fontSize * 0.072).toFixed(1)));
  const d = Math.max(2.2, Number((o * 0.82).toFixed(1)));
  const drop = Math.max(5.5, Math.round(fontSize * 0.14));

  return (
    <View style={styles.titleRow} pointerEvents="none">
      {chars.map((ch, idx) => {
        const norm = (idx - mid) / maxMid;
        const lift = norm * norm * (fontSize * 0.24);
        const tilt = norm * 6.5;
        return (
          <View
            key={`${idx}-${ch}`}
            style={{
              flexShrink: 0,
              transform: [{ translateY: lift }, { rotate: `${tilt}deg` }],
            }}
          >
            <Text style={[styles.outline, { fontSize, top: -d, left: -d }]}>{ch}</Text>
            <Text style={[styles.outline, { fontSize, top: -d, left: d }]}>{ch}</Text>
            <Text style={[styles.outline, { fontSize, top: d, left: -d }]}>{ch}</Text>
            <Text style={[styles.outline, { fontSize, top: d, left: d }]}>{ch}</Text>
            <Text style={[styles.outline, { fontSize, top: -o, left: 0 }]}>{ch}</Text>
            <Text style={[styles.outline, { fontSize, top: o, left: 0 }]}>{ch}</Text>
            <Text style={[styles.outline, { fontSize, top: 0, left: -o }]}>{ch}</Text>
            <Text style={[styles.outline, { fontSize, top: 0, left: o }]}>{ch}</Text>
            <Text style={[styles.outline, { fontSize, top: drop, left: 0 }]}>{ch}</Text>
            <Text style={[styles.fgChar, { fontSize, color }]}>{ch}</Text>
          </View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 15,
  },
  lockMedallion: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 3.5,
    borderBottomWidth: 7,
    borderColor: '#3B2E5A',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 7,
  },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  outline: {
    position: 'absolute',
    fontFamily: FONT.bold,
    color: '#261B47',
  },
  fgChar: {
    fontFamily: FONT.bold,
  },
});
