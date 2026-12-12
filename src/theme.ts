export const FONT = {
  regular: 'Fredoka_400Regular',
  medium: 'Fredoka_500Medium',
  semi: 'Fredoka_600SemiBold',
  bold: 'Fredoka_700Bold',
} as const;

export const COLORS = {
  sky: '#7FD6FF',
  skyDark: '#3FB1EA',
  sun: '#FFD23F',
  green: '#3DD68C',
  red: '#FF5A5F',
  orange: '#FF9F1C',
  purple: '#9B5DE5',
  pink: '#FF6FB5',
  ink: '#3B2E5A',
  paper: '#FFFFFF',
};

export interface PaletteColor {
  id: string;
  hex: string;
  premium?: boolean;
}

/** 16 canlı + pastel renk + silgi (beyaz). */
export const PALETTE: PaletteColor[] = [
  { id: 'red', hex: '#FF4D4D' },
  { id: 'orange', hex: '#FF9F1C' },
  { id: 'yellow', hex: '#FFD93D' },
  { id: 'green', hex: '#2ECC71' },
  { id: 'sky', hex: '#38BDF8' },
  { id: 'blue', hex: '#3B6FF0' },
  { id: 'purple', hex: '#A855F7' },
  { id: 'pink', hex: '#FF5FA8' },
  { id: 'brown', hex: '#8D5A3B' },
  { id: 'peach', hex: '#FFC9A3' },
  { id: 'cream', hex: '#FFF3A8' },
  { id: 'mint', hex: '#B5F0CC' },
  { id: 'baby', hex: '#BFE4FF' },
  { id: 'lavender', hex: '#D9C4FF' },
  { id: 'rose', hex: '#FFC2D9' },
  { id: 'grey', hex: '#AEB6C4' },
  { id: 'gold', hex: '#E6B422', premium: true },
  { id: 'silver', hex: '#C3CAD6', premium: true },
  { id: 'neonpink', hex: '#FF2FD0', premium: true },
  { id: 'neongreen', hex: '#3DFF2A', premium: true },
];

/** Hex rengi koyulaştırır (3D buton alt kenarı için). */
export function shade(hex: string, amount = 0.25): string {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * (1 - amount))));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}
