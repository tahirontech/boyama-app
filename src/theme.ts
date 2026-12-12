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

/** Düz renk paleti (Boya Kovası & Keçeli Kalem için). */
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

export interface GradientDef {
  id: string;
  label: string;
  colors: string[];
  premium?: boolean;
}

/** 12 canlı, doygun çok renkli gradyan (Gradyan Fırça için: 8 ücretsiz + 4 kilitli). */
export const GRADIENTS: GradientDef[] = [
  {
    id: 'rainbow',
    label: 'Gökkuşağı',
    colors: ['#FF2E4C', '#FF9F1C', '#FFE600', '#2ED573', '#1E90FF', '#A855F7'],
  },
  {
    id: 'sunburst',
    label: 'Sarı-Turuncu',
    colors: ['#FFF200', '#FFA800', '#FF4D00'],
  },
  {
    id: 'purple_lilac',
    label: 'Mor-Lila',
    colors: ['#F3C4FB', '#B5179E', '#5A189A'],
  },
  {
    id: 'blue_aqua',
    label: 'Mavi-Turkuaz',
    colors: ['#00F5D4', '#00BBF9', '#2563EB'],
  },
  {
    id: 'pink_red',
    label: 'Pembe-Kırmızı',
    colors: ['#FF85C0', '#FF2E7E', '#E6194B'],
  },
  {
    id: 'green_yellow',
    label: 'Yeşil-Sarı',
    colors: ['#FFF75E', '#52E575', '#059669'],
  },
  {
    id: 'sunset',
    label: 'Gün Batımı',
    colors: ['#FFD166', '#FF5E5B', '#8338EC'],
  },
  {
    id: 'ocean',
    label: 'Okyanus',
    colors: ['#72EFDD', '#0096C7', '#1D3557'],
  },
  {
    id: 'cotton_candy',
    label: 'Pamuk Şeker',
    colors: ['#FF70A6', '#FF9770', '#70D6FF', '#C77DFF'],
    premium: true,
  },
  {
    id: 'aurora',
    label: 'Kuzey Işıkları',
    colors: ['#00F5A0', '#00D9F5', '#8B5CF6', '#EC4899'],
    premium: true,
  },
  {
    id: 'dragon_fire',
    label: 'Ejderha Ateşi',
    colors: ['#FFF75E', '#FF7B00', '#D90429', '#7F1D1D'],
    premium: true,
  },
  {
    id: 'unicorn',
    label: 'Tekboynuz',
    colors: ['#FDE047', '#F472B6', '#C084FC', '#38BDF8'],
    premium: true,
  },
];

export const getGradient = (id?: string): GradientDef =>
  GRADIENTS.find((g) => g.id === id) ?? GRADIENTS[0];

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
