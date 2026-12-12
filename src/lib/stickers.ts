export interface StickerShape {
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  /** true ise dış beyaz çıkartma konturuna dahil edilmez (göz, ağız, iç parlama vb.) */
  detail?: boolean;
}

export interface StickerDef {
  id: string;
  label: string;
  premium?: boolean;
  /** Palet kutusu için yumuşak arka plan tonu */
  swatchBg: string;
  /** Palet kutusu 3D alt kenar rengi */
  border: string;
  /** 0..100 koordinat kutusunda vektör katmanlar */
  shapes: StickerShape[];
}

const r2 = (n: number) => Math.round(n * 100) / 100;

function circleD(cx: number, cy: number, r: number): string {
  return `M${r2(cx - r)} ${r2(cy)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(cx + r)} ${r2(cy)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(cx - r)} ${r2(cy)}Z`;
}

function ellipseD(cx: number, cy: number, rx: number, ry: number, deg = 0): string {
  const a = (deg * Math.PI) / 180;
  const dx = rx * Math.cos(a);
  const dy = rx * Math.sin(a);
  return `M${r2(cx - dx)} ${r2(cy - dy)}A${r2(rx)} ${r2(ry)} ${r2(deg)} 1 0 ${r2(cx + dx)} ${r2(cy + dy)}A${r2(rx)} ${r2(ry)} ${r2(deg)} 1 0 ${r2(cx - dx)} ${r2(cy - dy)}Z`;
}

function polyD(pts: [number, number][]): string {
  return pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${r2(x)} ${r2(y)}`).join('') + 'Z';
}

function starD(cx: number, cy: number, rOut: number, rIn: number, n = 5, deg = -90): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < n * 2; i++) {
    const rad = ((deg + (i * 180) / n) * Math.PI) / 180;
    const r = i % 2 === 0 ? rOut : rIn;
    pts.push([cx + Math.cos(rad) * r, cy + Math.sin(rad) * r]);
  }
  return polyD(pts);
}

/** Yuvarlatılmış köşeli yumuşak yıldız (Quadratic Bezier) */
function softStarD(cx: number, cy: number, rOut: number, rIn: number, n = 5, deg = -90): string {
  const verts: [number, number][] = [];
  for (let i = 0; i < n * 2; i++) {
    const rad = ((deg + (i * 180) / n) * Math.PI) / 180;
    const r = i % 2 === 0 ? rOut : rIn;
    verts.push([cx + Math.cos(rad) * r, cy + Math.sin(rad) * r]);
  }
  const m = verts.length;
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const p0 = mid(verts[m - 1], verts[0]);
  let d = `M${r2(p0[0])} ${r2(p0[1])}`;
  for (let i = 0; i < m; i++) {
    const v = verts[i];
    const next = mid(v, verts[(i + 1) % m]);
    d += `Q${r2(v[0])} ${r2(v[1])} ${r2(next[0])} ${r2(next[1])}`;
  }
  return d + 'Z';
}

const INK = '#3B2E5A';

function cuteFace(cx: number, cy: number, spread = 8.5, scale = 1): StickerShape[] {
  return [
    { d: ellipseD(cx - spread * 1.35, cy + 3 * scale, 3.4 * scale, 2.2 * scale), fill: '#FF758F', opacity: 0.7, detail: true },
    { d: ellipseD(cx + spread * 1.35, cy + 3 * scale, 3.4 * scale, 2.2 * scale), fill: '#FF758F', opacity: 0.7, detail: true },
    { d: circleD(cx - spread, cy - 0.5 * scale, 2.7 * scale), fill: INK, detail: true },
    { d: circleD(cx + spread, cy - 0.5 * scale, 2.7 * scale), fill: INK, detail: true },
    { d: circleD(cx - spread - 0.8 * scale, cy - 1.4 * scale, 1.0 * scale), fill: '#FFFFFF', detail: true },
    { d: circleD(cx + spread - 0.8 * scale, cy - 1.4 * scale, 1.0 * scale), fill: '#FFFFFF', detail: true },
    {
      d: `M${r2(cx - 4.2 * scale)} ${r2(cy + 3.2 * scale)}Q${r2(cx)} ${r2(cy + 8.2 * scale)} ${r2(cx + 4.2 * scale)} ${r2(cy + 3.2 * scale)}`,
      stroke: INK,
      strokeWidth: 2.3 * scale,
      detail: true,
    },
  ];
}

// 1) Parlayan Sarı Yıldız
function buildStarSticker(): StickerShape[] {
  return [
    { d: softStarD(50, 52, 33, 17.5, 5, -90), fill: '#FFB800' },
    { d: softStarD(50, 50.5, 30.5, 16.2, 5, -90), fill: '#FFE033' },
    { d: ellipseD(41, 37, 5.5, 2.6, -32), fill: '#FFF9C4', opacity: 0.85, detail: true },
    ...cuteFace(50, 53, 7.8, 0.95),
    { d: starD(79, 24, 7.2, 2.4, 4, 0), fill: '#38BDF8' },
    { d: starD(21, 27, 5.6, 1.9, 4, 0), fill: '#FF6FB5' },
  ];
}

// 2) Pembe Kalp
function buildHeartSticker(): StickerShape[] {
  const heart = (cx: number, cy: number, s: number) =>
    [
      `M${r2(cx)} ${r2(cy + 0.84 * s)}`,
      `C${r2(cx - 0.16 * s)} ${r2(cy + 0.72 * s)} ${r2(cx - 1.06 * s)} ${r2(cy + 0.18 * s)} ${r2(cx - 1.06 * s)} ${r2(cy - 0.34 * s)}`,
      `C${r2(cx - 1.06 * s)} ${r2(cy - 0.82 * s)} ${r2(cx - 0.64 * s)} ${r2(cy - 1.05 * s)} ${r2(cx - 0.27 * s)} ${r2(cy - 0.9 * s)}`,
      `C${r2(cx - 0.09 * s)} ${r2(cy - 0.82 * s)} ${r2(cx - 0.02 * s)} ${r2(cy - 0.68 * s)} ${r2(cx)} ${r2(cy - 0.56 * s)}`,
      `C${r2(cx + 0.02 * s)} ${r2(cy - 0.68 * s)} ${r2(cx + 0.09 * s)} ${r2(cy - 0.82 * s)} ${r2(cx + 0.27 * s)} ${r2(cy - 0.9 * s)}`,
      `C${r2(cx + 0.64 * s)} ${r2(cy - 1.05 * s)} ${r2(cx + 1.06 * s)} ${r2(cy - 0.82 * s)} ${r2(cx + 1.06 * s)} ${r2(cy - 0.34 * s)}`,
      `C${r2(cx + 1.06 * s)} ${r2(cy + 0.18 * s)} ${r2(cx + 0.16 * s)} ${r2(cy + 0.72 * s)} ${r2(cx)} ${r2(cy + 0.84 * s)}Z`,
    ].join('');
  return [
    { d: heart(50, 53, 29.5), fill: '#E61E6E' },
    { d: heart(50, 51, 27.5), fill: '#FF4D94' },
    { d: ellipseD(36.5, 36, 6.8, 3.4, -36), fill: '#FFC2DF', opacity: 0.9, detail: true },
    { d: circleD(43, 32.5, 2.1), fill: '#FFFFFF', opacity: 0.9, detail: true },
    ...cuteFace(50, 52, 7.6, 0.95),
  ];
}

// 3) Gökkuşağı
function buildRainbowSticker(): StickerShape[] {
  const arch = (r: number) => `M${r2(50 - r)} 62A${r2(r)} ${r2(r)} 0 0 1 ${r2(50 + r)} 62`;
  const cloud = (cx: number, cy: number): StickerShape[] => [
    { d: circleD(cx - 7.5, cy + 2, 7.2), fill: '#FFFFFF' },
    { d: circleD(cx + 7.5, cy + 2, 7.2), fill: '#FFFFFF' },
    { d: circleD(cx, cy - 2.5, 8.8), fill: '#FFFFFF' },
    { d: `M${r2(cx - 8)} ${r2(cy + 2)}H${r2(cx + 8)}V${r2(cy + 9.2)}H${r2(cx - 8)}Z`, fill: '#FFFFFF' },
    { d: ellipseD(cx, cy + 6.5, 11, 2.4), fill: '#BAE6FD', opacity: 0.7, detail: true },
  ];
  return [
    { d: arch(30), stroke: '#FF4757', strokeWidth: 6.2 },
    { d: arch(24.3), stroke: '#FF9F1C', strokeWidth: 6.2 },
    { d: arch(18.6), stroke: '#FFD93D', strokeWidth: 6.2 },
    { d: arch(13), stroke: '#2ED573', strokeWidth: 6.0 },
    { d: arch(7.8), stroke: '#38BDF8', strokeWidth: 5.5 },
    ...cloud(24, 63),
    ...cloud(76, 63),
  ];
}

// 4) Şirin Çiçek
function buildFlowerSticker(): StickerShape[] {
  const petals: StickerShape[] = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 60;
    const rad = (a * Math.PI) / 180;
    const px = 50 + Math.cos(rad) * 18.5;
    const py = 48 + Math.sin(rad) * 18.5;
    petals.push({
      d: ellipseD(px, py, 13, 10.2, a),
      fill: i % 2 === 0 ? '#FF5FA2' : '#FF85B8',
    });
  }
  return [
    { d: ellipseD(33, 73, 11, 5.8, -28), fill: '#2ECC71' },
    { d: ellipseD(67, 73, 11, 5.8, 28), fill: '#27AE60' },
    ...petals,
    { d: circleD(50, 48, 13.8), fill: '#FFB800' },
    { d: circleD(50, 47.2, 12.4), fill: '#FFE033' },
    ...cuteFace(50, 48.5, 5.4, 0.78),
  ];
}

// 5) Pati İzi
function buildPawSticker(): StickerShape[] {
  const beans: [number, number, number][] = [
    [24, 42, -24],
    [40, 27, -8],
    [60, 27, 8],
    [76, 42, 24],
  ];
  return [
    // Dış çikolata/karamel pati yastıkları
    {
      d: 'M50 42 C37 42 27 52 27 63 C27 71 33 76 41 75 C45 74.5 47.5 73 50 73 C52.5 73 55 74.5 59 75 C67 76 73 71 73 63 C73 52 63 42 50 42 Z',
      fill: '#7F4F38',
    },
    ...beans.map(([x, y, a]) => ({ d: ellipseD(x, y, 8.2, 10.8, a), fill: '#7F4F38' })),
    // İç pembe yastık detayları
    {
      d: 'M50 49 C41 49 34 56 34 63 C34 68 38 71 43 70.5 C46.5 70 48 69 50 69 C52 69 53.5 70 57 70.5 C62 71 66 68 66 63 C66 56 59 49 50 49 Z',
      fill: '#FF85A8',
      detail: true,
    },
    ...beans.map(([x, y, a]) => ({ d: ellipseD(x, y + 0.8, 4.6, 6.4, a), fill: '#FF85A8', detail: true })),
  ];
}

// 6) Gülen Güneş
function buildSunSticker(): StickerShape[] {
  return [
    { d: softStarD(50, 50, 35.5, 25.5, 10, -90), fill: '#FF9F1C' },
    { d: circleD(50, 50, 22.5), fill: '#FFD93D' },
    { d: ellipseD(41, 36, 6.5, 3, -28), fill: '#FFF7AE', opacity: 0.85, detail: true },
    ...cuteFace(50, 52, 7.6, 0.95),
  ];
}

// 7) Taç (Premium)
function buildCrownSticker(): StickerShape[] {
  return [
    { d: 'M18 68 L14 34 L36 49 L50 24 L64 49 L86 34 L82 68 Z', fill: '#FFB703' },
    { d: 'M20 66 L17 38 L36 51 L50 28 L64 51 L83 38 L80 66 Z', fill: '#FFD60A', detail: true },
    { d: 'M18 64 H82 V74 H18 Z', fill: '#FB8500' },
    { d: circleD(14, 32, 4.8), fill: '#FFD60A' },
    { d: circleD(50, 22, 5.6), fill: '#FFD60A' },
    { d: circleD(86, 32, 4.8), fill: '#FFD60A' },
    { d: polyD([[50, 44], [56, 53], [50, 61], [44, 53]]), fill: '#FF2E63', detail: true },
    { d: circleD(30, 57, 4), fill: '#00BBF9', detail: true },
    { d: circleD(70, 57, 4), fill: '#2EC4B6', detail: true },
  ];
}

// 8) Kelebek (Premium)
function buildButterflySticker(): StickerShape[] {
  return [
    { d: 'M46 31 Q38 18 31 21', stroke: INK, strokeWidth: 2.6 },
    { d: 'M54 31 Q62 18 69 21', stroke: INK, strokeWidth: 2.6 },
    { d: circleD(31, 21, 2.5), fill: '#FF4D94' },
    { d: circleD(69, 21, 2.5), fill: '#FF4D94' },
    // Alt kanatlar
    { d: ellipseD(34, 62, 17, 13, -28), fill: '#00BBF9' },
    { d: ellipseD(66, 62, 17, 13, 28), fill: '#00BBF9' },
    // Üst kanatlar
    { d: ellipseD(30, 41, 21, 15, 24), fill: '#FF4D94' },
    { d: ellipseD(70, 41, 21, 15, -24), fill: '#FF4D94' },
    // Kanat benekleri
    { d: circleD(26, 39, 5.5), fill: '#FFD93D', detail: true },
    { d: circleD(74, 39, 5.5), fill: '#FFD93D', detail: true },
    { d: circleD(32, 64, 3.6), fill: '#FFFFFF', opacity: 0.9, detail: true },
    { d: circleD(68, 64, 3.6), fill: '#FFFFFF', opacity: 0.9, detail: true },
    // Gövde
    { d: ellipseD(50, 52, 4.8, 21), fill: INK },
  ];
}

// 9) Kurdele (Premium)
function buildBowSticker(): StickerShape[] {
  return [
    { d: 'M44 52 L28 79 L38 76 L46 82 L50 56 Z', fill: '#D81B60' },
    { d: 'M56 52 L72 79 L62 76 L54 82 L50 56 Z', fill: '#D81B60' },
    { d: 'M48 48 C34 26 15 28 15 47 C15 66 34 67 48 51 Z', fill: '#FF3E7F' },
    { d: 'M52 48 C66 26 85 28 85 47 C85 66 66 67 52 51 Z', fill: '#FF3E7F' },
    { d: circleD(27, 42, 3.2), fill: '#FFFFFF', opacity: 0.88, detail: true },
    { d: circleD(33, 53, 2.6), fill: '#FFFFFF', opacity: 0.88, detail: true },
    { d: circleD(73, 42, 3.2), fill: '#FFFFFF', opacity: 0.88, detail: true },
    { d: circleD(67, 53, 2.6), fill: '#FFFFFF', opacity: 0.88, detail: true },
    { d: ellipseD(50, 49, 8.5, 10), fill: '#FF75A0' },
  ];
}

// 10) Dondurma (Premium)
function buildIceCreamSticker(): StickerShape[] {
  return [
    { d: 'M34 52 L50 86 L66 52 Z', fill: '#F4A261' },
    { d: 'M39 58 L59 68 M37 66 L54 75 M61 58 L41 68 M63 66 L46 75', stroke: '#C96A1B', strokeWidth: 2, detail: true },
    { d: circleD(39, 46, 13.5), fill: '#4CD995' },
    { d: circleD(61, 46, 13.5), fill: '#70D6FF' },
    { d: circleD(50, 33, 15.5), fill: '#FF70A6' },
    { d: circleD(45, 31, 2.1), fill: '#FFD93D', detail: true },
    { d: circleD(56, 35, 2.1), fill: '#FFFFFF', detail: true },
    { d: circleD(50, 25, 2.0), fill: '#70D6FF', detail: true },
    { d: circleD(50, 17, 5.5), fill: '#FF2E4C' },
    { d: 'M51 12 Q56 7 60 10', stroke: '#2ECC71', strokeWidth: 2.2 },
  ];
}

// 11) Roket (Premium)
function buildRocketSticker(): StickerShape[] {
  return [
    { d: 'M42 68 Q50 90 58 68 Z', fill: '#FF6B00' },
    { d: 'M45 68 Q50 82 55 68 Z', fill: '#FFE600', detail: true },
    { d: 'M34 52 L21 68 L36 66 Z', fill: '#FF4757' },
    { d: 'M66 52 L79 68 L64 66 Z', fill: '#FF4757' },
    { d: 'M50 15 C36 27 34 47 36 68 H64 C66 47 64 27 50 15 Z', fill: '#F1F5F9' },
    { d: 'M50 15 C42 22 38 30 37 35 H63 C62 30 58 22 50 15 Z', fill: '#FF4757' },
    { d: circleD(50, 47, 9.5), fill: '#475569', detail: true },
    { d: circleD(50, 47, 6.8), fill: '#38BDF8', detail: true },
    { d: circleD(47.8, 44.8, 2.1), fill: '#FFFFFF', detail: true },
  ];
}

// 12) Elmas (Premium)
function buildDiamondSticker(): StickerShape[] {
  return [
    { d: polyD([[30, 26], [70, 26], [85, 44], [50, 83], [15, 44]]), fill: '#00BBF9' },
    { d: polyD([[30, 26], [70, 26], [62, 44], [38, 44]]), fill: '#BAE6FD', detail: true },
    { d: polyD([[30, 26], [38, 44], [15, 44]]), fill: '#7DD3FC', detail: true },
    { d: polyD([[70, 26], [85, 44], [62, 44]]), fill: '#38BDF8', detail: true },
    { d: polyD([[38, 44], [62, 44], [50, 83]]), fill: '#38BDF8', detail: true },
    { d: polyD([[15, 44], [38, 44], [50, 83]]), fill: '#0284C7', detail: true },
    { d: starD(77, 21, 5.8, 1.9, 4, 0), fill: '#FFD93D' },
  ];
}

export const STICKERS: StickerDef[] = [
  // Ücretsiz (6 adet)
  { id: 'star', label: 'Parlayan Yıldız', swatchBg: '#FFF4C2', border: '#E09F1F', shapes: buildStarSticker() },
  { id: 'heart', label: 'Pembe Kalp', swatchBg: '#FFE0EE', border: '#D43F7A', shapes: buildHeartSticker() },
  { id: 'rainbow', label: 'Gökkuşağı', swatchBg: '#DFF4FF', border: '#4DA3D9', shapes: buildRainbowSticker() },
  { id: 'flower', label: 'Şirin Çiçek', swatchBg: '#E6F9EC', border: '#46B86E', shapes: buildFlowerSticker() },
  { id: 'paw', label: 'Pati İzi', swatchBg: '#FDEBD2', border: '#B87B4B', shapes: buildPawSticker() },
  { id: 'sun', label: 'Gülen Güneş', swatchBg: '#FFF0C2', border: '#E58A1E', shapes: buildSunSticker() },
  // Kilitli / Premium (6 adet)
  { id: 'crown', label: 'Taç', premium: true, swatchBg: '#FFF3C4', border: '#D99B00', shapes: buildCrownSticker() },
  { id: 'butterfly', label: 'Kelebek', premium: true, swatchBg: '#FCE7F3', border: '#C94A90', shapes: buildButterflySticker() },
  { id: 'bow', label: 'Kurdele', premium: true, swatchBg: '#FFE4EC', border: '#C92A5E', shapes: buildBowSticker() },
  { id: 'icecream', label: 'Dondurma', premium: true, swatchBg: '#E5FAF2', border: '#3EB88A', shapes: buildIceCreamSticker() },
  { id: 'rocket', label: 'Roket', premium: true, swatchBg: '#E2E8F8', border: '#5A6FA8', shapes: buildRocketSticker() },
  { id: 'diamond', label: 'Elmas', premium: true, swatchBg: '#E0F6FF', border: '#1A94C9', shapes: buildDiamondSticker() },
];

export const getSticker = (id?: string): StickerDef =>
  STICKERS.find((s) => s.id === id) ?? STICKERS[0];
