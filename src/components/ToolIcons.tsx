import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

interface IconProps {
  size: number;
  color?: string; // seçili renk (uç/boya rengi)
}

const OUT = '#4A3B6B';
const SW = 2.4;

/** Boya kovası: dökülen boya seçili renk. */
export function BucketIcon({ size, color = '#FF4D4D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <G rotation={-12} origin="24, 26">
        <Path d="M13 17 Q24 -1 35 17" fill="none" stroke={OUT} strokeWidth={SW} strokeLinecap="round" />
        <Path d="M11 18 H37 L33 39 Q24 43 15 39 Z" fill="#4DA3FF" stroke={OUT} strokeWidth={SW} strokeLinejoin="round" />
        <Path d="M13 26 H35 L33.5 34 H14.5 Z" fill="#7CC0FF" />
        <Ellipse cx="24" cy="18" rx="13" ry="4.2" fill={color} stroke={OUT} strokeWidth={SW} />
      </G>
      <Path d="M38 32 Q45 41 40 44 Q34 44 38 32 Z" fill={color} stroke={OUT} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}

/** Keçeli kalem. */
export function MarkerIcon({ size, color = '#FF4D4D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <G rotation={45} origin="24, 24">
        <Rect x="18" y="3" width="12" height="9" rx="3" fill="#FFFFFF" stroke={OUT} strokeWidth={SW} />
        <Rect x="17" y="10" width="14" height="22" rx="3" fill={color} stroke={OUT} strokeWidth={SW} />
        <Rect x="17" y="18" width="14" height="5" fill="#FFFFFF" opacity={0.55} />
        <Path d="M18 32 H30 L27 40 H21 Z" fill="#FFFFFF" stroke={OUT} strokeWidth={SW} strokeLinejoin="round" />
        <Path d="M21 40 H27 L25.5 45 H22.5 Z" fill={color} stroke={OUT} strokeWidth={2} strokeLinejoin="round" />
      </G>
    </Svg>
  );
}

/** Sulu boya fırçası. */
export function BrushIcon({ size, color = '#FF4D4D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <G rotation={40} origin="24, 24">
        <Rect x="21" y="2" width="6" height="22" rx="3" fill="#E0A458" stroke={OUT} strokeWidth={SW} />
        <Rect x="19" y="22" width="10" height="9" rx="1.5" fill="#C9D2DF" stroke={OUT} strokeWidth={SW} />
        <Path d="M19.5 31 H28.5 Q31 40 24 46 Q17 40 19.5 31 Z" fill={color} stroke={OUT} strokeWidth={SW} strokeLinejoin="round" />
      </G>
    </Svg>
  );
}

/** Kurşun/pastel kalem. */
export function PencilIcon({ size, color = '#FF4D4D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <G rotation={40} origin="24, 24">
        <Rect x="18" y="2" width="12" height="6" rx="2" fill="#FF8FB8" stroke={OUT} strokeWidth={SW} />
        <Rect x="18" y="7" width="12" height="3" fill="#C9D2DF" stroke={OUT} strokeWidth={1.6} />
        <Rect x="18" y="10" width="12" height="22" fill="#FFD23F" stroke={OUT} strokeWidth={SW} />
        <Rect x="22.5" y="10" width="3" height="22" fill="#FFE98A" />
        <Path d="M18 32 H30 L24 45 Z" fill="#F7D3A3" stroke={OUT} strokeWidth={SW} strokeLinejoin="round" />
        <Path d="M22 40 H26 L24 45 Z" fill={color} />
      </G>
    </Svg>
  );
}

/** Klasik pembe-mavi silgi. */
export function EraserIcon({ size }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <G rotation={-35} origin="24, 24">
        <Rect x="4" y="14" width="22" height="20" rx="4" fill="#4DA3FF" stroke={OUT} strokeWidth={SW} />
        <Rect x="24" y="14" width="20" height="20" rx="4" fill="#FF8FB8" stroke={OUT} strokeWidth={SW} />
        <Rect x="23" y="14" width="3.5" height="20" fill="#FFFFFF" stroke={OUT} strokeWidth={1.6} />
        <Circle cx="35" cy="24" r="2" fill="#FFD0E2" />
      </G>
    </Svg>
  );
}
