import React from 'react';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient as SvgLinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { getPattern } from '../lib/patterns';
import { getGradient } from '../theme';

interface IconProps {
  size: number;
  color?: string;
}

const OUT = '#4A3B6B';
const SW = 2.4;

/** İki ucu tırtıklı Bimi Boo tarzı Desen Bandı (Washi Tape / Pattern Swatch) dış yolu */
const TAPE_PATH =
  'M 6 12 H 42 L 39.2 15 L 42.5 18 L 39.2 21 L 42.5 24 L 39.2 27 L 42.5 30 L 39.2 33 L 42 36 H 6 L 8.8 33 L 5.5 30 L 8.8 27 L 5.5 24 L 8.8 21 L 5.5 18 L 8.8 15 Z';

/** 1) Boya Kovası (Tap-to-Fill): dökülen boya seçili renk. */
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

/** 2) Keçeli Kalem (Marker). */
export function MarkerIcon({ size, color = '#FF4D4D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <G rotation={42} origin="24, 24">
        <Rect x="18" y="3" width="12" height="9" rx="3" fill="#FFFFFF" stroke={OUT} strokeWidth={SW} />
        <Rect x="17" y="10" width="14" height="22" rx="3" fill={color} stroke={OUT} strokeWidth={SW} />
        <Rect x="17" y="18" width="14" height="5" fill="#FFFFFF" opacity={0.55} />
        <Path d="M18 32 H30 L27 40 H21 Z" fill="#FFFFFF" stroke={OUT} strokeWidth={SW} strokeLinejoin="round" />
        <Path d="M21 40 H27 L25.5 45 H22.5 Z" fill={color} stroke={OUT} strokeWidth={2} strokeLinejoin="round" />
      </G>
    </Svg>
  );
}

/** 3) Canlı Gradyan Fırçası (Gradient Brush): fırça ucu ve boya damlası seçili gradyanı gösterir. */
export function GradientBrushIcon({ size, gradientId = 'rainbow' }: { size: number; gradientId?: string }) {
  const grad = getGradient(gradientId);
  const gid = `brush-grad-${grad.id}`;
  const last = Math.max(1, grad.colors.length - 1);
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <SvgLinearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
          {grad.colors.map((c, idx) => (
            <Stop key={idx} offset={`${Math.round((idx / last) * 100)}%`} stopColor={c} />
          ))}
        </SvgLinearGradient>
      </Defs>
      <G rotation={38} origin="24, 24">
        <Rect x="20.5" y="2" width="7" height="20" rx="3.5" fill="#F4A261" stroke={OUT} strokeWidth={SW} />
        <Rect x="18.5" y="21" width="11" height="8.5" rx="1.8" fill="#DCE4EF" stroke={OUT} strokeWidth={SW} />
        <Path
          d="M18.5 29.5 H29.5 Q32.5 39.5 24 46.5 Q15.5 39.5 18.5 29.5 Z"
          fill={`url(#${gid})`}
          stroke={OUT}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
      </G>
      <Path
        d="M10 13 C6 20 15 24 13 15 Z"
        fill={`url(#${gid})`}
        stroke={OUT}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * 4) Desen Fırçası ikonu: İki kenarı tırtıklı Desen Bandı (Washi Tape / Pattern Swatch).
 * İçindeki desen, seçili `patternId` değiştikçe dinamik olarak güncellenir.
 */
export function PatternTapeIcon({ size, patternId = 'polka' }: { size: number; patternId?: string }) {
  const pat = getPattern(patternId);
  const clipId = `washi-tape-${pat.id}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <ClipPath id={clipId}>
          <Path d={TAPE_PATH} />
        </ClipPath>
      </Defs>
      <G rotation={-15} origin="24, 24">
        <Path d={TAPE_PATH} fill="rgba(59,46,90,0.2)" transform="translate(0, 2.2)" />
        <G clipPath={`url(#${clipId})`}>
          <Rect x="4" y="10" width="40" height="28" fill={pat.bg} />
          {[5, 29].map((ox) => (
            <G key={ox} transform={`translate(${ox}, 12) scale(0.24)`}>
              {pat.shapes.map((s, idx) => (
                <Path key={idx} d={s.d} fill={s.fill} fillOpacity={s.opacity ?? 1} />
              ))}
            </G>
          ))}
          <Rect x="4" y="12" width="40" height="4.5" fill="#FFFFFF" opacity={0.26} />
        </G>
        <Path d={TAPE_PATH} fill="none" stroke={OUT} strokeWidth={2.2} strokeLinejoin="round" />
      </G>
    </Svg>
  );
}

/** 5) Çıkartma / Damga Makinesi (Rubber Stamp & Star Sticker) SVG ikonu. */
export function StickerStampIcon({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <G rotation={-8} origin="24, 25">
        {/* Alt kauçuk damga pedi */}
        <Rect x="10" y="36.5" width="28" height="5.5" rx="2.5" fill="#FF9F1C" stroke={OUT} strokeWidth={SW} />
        {/* Mavi damga gövdesi */}
        <Rect x="7.5" y="26.5" width="33" height="11" rx="4.5" fill="#38BDF8" stroke={OUT} strokeWidth={SW} />
        <Rect x="10" y="28.5" width="28" height="3" rx="1.5" fill="#FFFFFF" opacity={0.35} />
        {/* Sap boynu */}
        <Path d="M19.5 17 H28.5 L31 26.5 H17 Z" fill="#FFD166" stroke={OUT} strokeWidth={SW} strokeLinejoin="round" />
        {/* Pembe topuz tutamak */}
        <Circle cx="24" cy="12" r="8.2" fill="#FF5FA8" stroke={OUT} strokeWidth={SW} />
        <Ellipse cx="21.2" cy="9.2" rx="3.2" ry="1.8" rotation={-28} origin="21.2, 9.2" fill="#FFFFFF" opacity={0.6} />
        {/* Gövde üzerinde altın yıldız çıkartma amblemi */}
        <Path
          d="M24 27.6 L25.6 30.8 L29.1 31.3 L26.5 33.7 L27.2 37.2 L24 35.5 L20.8 37.2 L21.5 33.7 L18.9 31.3 L22.4 30.8 Z"
          fill="#FFE033"
          stroke={OUT}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      </G>
      {/* Parıltı yıldızcıkları */}
      <Path d="M39.5 9 L40.8 12.2 L44 13.5 L40.8 14.8 L39.5 18 L38.2 14.8 L35 13.5 L38.2 12.2 Z" fill="#FFD93D" stroke={OUT} strokeWidth={1.1} />
      <Path d="M8.5 16 L9.4 18.2 L11.6 19.1 L9.4 20 L8.5 22.2 L7.6 20 L5.4 19.1 L7.6 18.2 Z" fill="#70D6FF" stroke={OUT} strokeWidth={1} />
    </Svg>
  );
}

/** 6) Klasik pembe-mavi gerçekçi silgi (Eraser). */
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
