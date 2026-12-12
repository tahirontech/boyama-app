export interface PatternShape {
  d: string;
  fill: string;
  opacity?: number;
}

export interface PatternDef {
  id: string;
  label: string;
  premium?: boolean;
  /** 100x100 karo zemin rengi */
  bg: string;
  /** 3D buton alt kenar gölge rengi */
  border: string;
  /** Görünüm (viewBox ~700) uzayında tek karonun boyutu */
  tileUnits: number;
  /** 0..100 koordinat uzayında kesintisiz (seamless) vektör şekiller */
  shapes: PatternShape[];
}

const r2 = (n: number) => Math.round(n * 100) / 100;

function rotPt(x: number, y: number, deg: number): [number, number] {
  if (!deg) return [x, y];
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
}

function circleD(cx: number, cy: number, r: number): string {
  return `M${r2(cx - r)} ${r2(cy)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(cx + r)} ${r2(cy)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(cx - r)} ${r2(cy)}Z`;
}

function ellipseD(cx: number, cy: number, rx: number, ry: number, deg = 0): string {
  const [dx, dy] = rotPt(rx, 0, deg);
  return `M${r2(cx - dx)} ${r2(cy - dy)}A${r2(rx)} ${r2(ry)} ${r2(deg)} 1 0 ${r2(cx + dx)} ${r2(cy + dy)}A${r2(rx)} ${r2(ry)} ${r2(deg)} 1 0 ${r2(cx - dx)} ${r2(cy - dy)}Z`;
}

function rectD(x: number, y: number, w: number, h: number): string {
  return `M${r2(x)} ${r2(y)}H${r2(x + w)}V${r2(y + h)}H${r2(x)}Z`;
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

function heartD(cx: number, cy: number, s: number, deg = 0): string {
  const T = (x: number, y: number) => {
    const [rx, ry] = rotPt(x * s, y * s, deg);
    return `${r2(cx + rx)} ${r2(cy + ry)}`;
  };
  return [
    `M${T(0, 0.85)}`,
    `C${T(-0.15, 0.72)} ${T(-1.05, 0.18)} ${T(-1.05, -0.36)}`,
    `C${T(-1.05, -0.82)} ${T(-0.65, -1.05)} ${T(-0.28, -0.92)}`,
    `C${T(-0.1, -0.85)} ${T(-0.02, -0.7)} ${T(0, -0.58)}`,
    `C${T(0.02, -0.7)} ${T(0.1, -0.85)} ${T(0.28, -0.92)}`,
    `C${T(0.65, -1.05)} ${T(1.05, -0.82)} ${T(1.05, -0.36)}`,
    `C${T(1.05, 0.18)} ${T(0.15, 0.72)} ${T(0, 0.85)}Z`,
  ].join('');
}

function leafD(cx: number, cy: number, s: number, deg = 0): { blade: string; vein: string } {
  const T = (x: number, y: number) => {
    const [rx, ry] = rotPt(x * s, y * s, deg);
    return `${r2(cx + rx)} ${r2(cy + ry)}`;
  };
  const blade = [
    `M${T(0, 1.05)}`,
    `C${T(-0.78, 0.55)} ${T(-0.82, -0.35)} ${T(0, -1.08)}`,
    `C${T(0.82, -0.35)} ${T(0.78, 0.55)} ${T(0, 1.05)}Z`,
  ].join('');
  const vein = `M${T(-0.06, 0.92)}L${T(0, -0.78)}L${T(0.06, 0.92)}Z`;
  return { blade, vein };
}

/** Kenarlara taşan motifleri 100x100 karo sınırlarında sararak %100 seamless tekrar sağlar. */
function withWrap(cx: number, cy: number, margin: number, emit: (x: number, y: number) => PatternShape[]): PatternShape[] {
  const out: PatternShape[] = [];
  for (const ox of [-100, 0, 100]) {
    const x = cx + ox;
    if (x < -margin || x > 100 + margin) continue;
    for (const oy of [-100, 0, 100]) {
      const y = cy + oy;
      if (y < -margin || y > 100 + margin) continue;
      out.push(...emit(x, y));
    }
  }
  return out;
}

// 1) Kırmızı-Beyaz Puantiye
function buildPolka(): PatternShape[] {
  const centers: [number, number][] = [
    [20, 22],
    [70, 22],
    [45, 72],
    [95, 72],
  ];
  return centers.flatMap(([x, y]) => withWrap(x, y, 14, (cx, cy) => [{ d: circleD(cx, cy, 11.5), fill: '#FFFFFF' }]));
}

// 2) Turuncu Pötikare (Ekose)
function buildGingham(): PatternShape[] {
  const shapes: PatternShape[] = [];
  for (const pos of [0, 50]) {
    shapes.push({ d: rectD(0, pos, 100, 25), fill: '#FFB35C' });
    shapes.push({ d: rectD(pos, 0, 25, 100), fill: '#FFB35C', opacity: 0.65 });
  }
  for (const x of [0, 50]) {
    for (const y of [0, 50]) {
      shapes.push({ d: rectD(x, y, 25, 25), fill: '#FF7A1A' });
    }
  }
  return shapes;
}

// 3) Yeşil-Beyaz Papatyalar
function buildDaisy(): PatternShape[] {
  const flower = (cx: number, cy: number, sc: number, rot: number): PatternShape[] => {
    const petals: PatternShape[] = [];
    for (let i = 0; i < 6; i++) {
      const a = rot + i * 60;
      const rad = (a * Math.PI) / 180;
      const px = cx + Math.cos(rad) * 9.5 * sc;
      const py = cy + Math.sin(rad) * 9.5 * sc;
      petals.push({ d: ellipseD(px, py, 7.2 * sc, 4.6 * sc, a), fill: '#FFFFFF' });
    }
    petals.push({ d: circleD(cx, cy, 5.6 * sc), fill: '#FFD43B' });
    return petals;
  };
  return [
    ...withWrap(25, 25, 20, (x, y) => flower(x, y, 1, 0)),
    ...withWrap(75, 75, 20, (x, y) => flower(x, y, 1, 15)),
    ...withWrap(75, 25, 18, (x, y) => flower(x, y, 0.8, 30)),
    ...withWrap(25, 75, 18, (x, y) => flower(x, y, 0.8, 45)),
    { d: circleD(50, 8, 2.2), fill: '#9EF0C0' },
    { d: circleD(8, 50, 2.2), fill: '#9EF0C0' },
    { d: circleD(50, 52, 2.4), fill: '#9EF0C0' },
    { d: circleD(92, 50, 2.2), fill: '#9EF0C0' },
  ];
}

// 4) Mavi-Sarı Yıldızlar
function buildStars(): PatternShape[] {
  return [
    ...withWrap(25, 25, 18, (x, y) => [{ d: starD(x, y, 14.5, 6.8, 5, -90), fill: '#FFD93D' }]),
    ...withWrap(75, 75, 18, (x, y) => [{ d: starD(x, y, 14.5, 6.8, 5, -75), fill: '#FFD93D' }]),
    ...withWrap(75, 25, 15, (x, y) => [{ d: starD(x, y, 10.5, 5, 5, -55), fill: '#FFF08A' }]),
    ...withWrap(25, 75, 15, (x, y) => [{ d: starD(x, y, 10.5, 5, 5, -105), fill: '#FFF08A' }]),
    { d: starD(50, 8, 4.2, 1.5, 4, 0), fill: '#BAE6FD' },
    { d: starD(8, 50, 4.2, 1.5, 4, 0), fill: '#BAE6FD' },
    { d: starD(50, 52, 4.5, 1.6, 4, 0), fill: '#FFFFFF' },
    { d: starD(92, 50, 4.2, 1.5, 4, 0), fill: '#BAE6FD' },
  ];
}

// 5) Gökkuşağı Çizgileri (u = x + y mod 100 üzerinden %100 dikişsiz 45° diyagonal)
function buildRainbow(): PatternShape[] {
  const cols = ['#FF4D5A', '#FF9F1C', '#FFD93D', '#36D678', '#38BDF8', '#A855F7'];
  const step = 100 / cols.length;
  const shapes: PatternShape[] = [];
  for (let cyc = -1; cyc <= 2; cyc++) {
    for (let i = 0; i < cols.length; i++) {
      const u0 = cyc * 100 + i * step;
      const u1 = u0 + step + 0.6;
      if (u1 < 0 || u0 > 200) continue;
      shapes.push({
        d: polyD([
          [-40, u0 + 40],
          [u0 + 40, -40],
          [u1 + 40, -40],
          [-40, u1 + 40],
        ]),
        fill: cols[i],
      });
    }
  }
  return shapes;
}

// 6) Pati İzleri (Premium)
function buildPaws(): PatternShape[] {
  const paw = (cx: number, cy: number, sc: number, deg: number, col: string): PatternShape[] => {
    const P = (x: number, y: number) => {
      const [rx, ry] = rotPt(x * sc, y * sc, deg);
      return [cx + rx, cy + ry] as [number, number];
    };
    const [px, py] = P(0, 4.2);
    const beans: [number, number, number][] = [
      [-8.5, -3.2, -22],
      [-3.1, -8.2, -8],
      [3.1, -8.2, 8],
      [8.5, -3.2, 22],
    ];
    return [
      { d: ellipseD(px, py, 7.6 * sc, 5.8 * sc, deg), fill: col },
      ...beans.map(([bx, by, a]) => {
        const [tx, ty] = P(bx, by);
        return { d: ellipseD(tx, ty, 2.9 * sc, 4.1 * sc, deg + a), fill: col };
      }),
    ];
  };
  return [
    ...withWrap(25, 27, 18, (x, y) => paw(x, y, 1.05, -16, '#8C4A32')),
    ...withWrap(75, 77, 18, (x, y) => paw(x, y, 1.05, 14, '#8C4A32')),
    ...withWrap(75, 26, 16, (x, y) => paw(x, y, 0.88, 18, '#DF6B46')),
    ...withWrap(25, 76, 16, (x, y) => paw(x, y, 0.88, -14, '#DF6B46')),
  ];
}

// 7) Geometrik Baklava / Argyle (Premium)
function buildArgyle(): PatternShape[] {
  const diamond = (cx: number, cy: number, rx: number, ry: number) =>
    polyD([
      [cx, cy - ry],
      [cx + rx, cy],
      [cx, cy + ry],
      [cx - rx, cy],
    ]);
  return [
    { d: diamond(25, 50, 25, 50), fill: '#14B8A6' },
    { d: diamond(75, 50, 25, 50), fill: '#F43F5E' },
    { d: diamond(50, 0, 25, 50), fill: '#F59E0B' },
    { d: diamond(50, 100, 25, 50), fill: '#F59E0B' },
    { d: diamond(0, 0, 25, 50), fill: '#8B5CF6' },
    { d: diamond(100, 0, 25, 50), fill: '#8B5CF6' },
    { d: diamond(0, 100, 25, 50), fill: '#8B5CF6' },
    { d: diamond(100, 100, 25, 50), fill: '#8B5CF6' },
    { d: diamond(25, 50, 9, 18), fill: '#99F6E4', opacity: 0.7 },
    { d: diamond(75, 50, 9, 18), fill: '#FECDD3', opacity: 0.7 },
  ];
}

// 8) Kalpler (Premium)
function buildHearts(): PatternShape[] {
  return [
    ...withWrap(25, 26, 18, (x, y) => [{ d: heartD(x, y, 13.5, -12), fill: '#FF2171' }]),
    ...withWrap(75, 76, 18, (x, y) => [{ d: heartD(x, y, 13.5, 12), fill: '#FF2171' }]),
    ...withWrap(75, 26, 16, (x, y) => [{ d: heartD(x, y, 10.5, 14), fill: '#FFFFFF' }]),
    ...withWrap(25, 76, 16, (x, y) => [{ d: heartD(x, y, 10.5, -14), fill: '#FFFFFF' }]),
    { d: circleD(50, 12, 2.4), fill: '#FFE4F0' },
    { d: circleD(12, 50, 2.4), fill: '#FFE4F0' },
    { d: circleD(50, 52, 2.6), fill: '#FF6B9E' },
    { d: circleD(88, 50, 2.4), fill: '#FFE4F0' },
  ];
}

// 9) Mor-Altın Galaksi / Yıldızlar (Premium)
function buildGalaxy(): PatternShape[] {
  const crescentD = (cx: number, cy: number, r: number) =>
    `M${r2(cx - r * 0.2)} ${r2(cy - r)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(cx + r * 0.85)} ${r2(cy + r * 0.52)}A${r2(r * 0.78)} ${r2(r * 0.78)} 0 1 1 ${r2(cx - r * 0.2)} ${r2(cy - r)}Z`;
  return [
    { d: circleD(28, 30, 22), fill: '#6D28D9', opacity: 0.35 },
    { d: circleD(74, 72, 24), fill: '#7C3AED', opacity: 0.32 },
    ...withWrap(26, 26, 16, (x, y) => [{ d: crescentD(x, y, 12), fill: '#FBBF24' }]),
    ...withWrap(74, 74, 18, (x, y) => [
      { d: ellipseD(x, y, 16, 4.5, -22), fill: '#FDE68A', opacity: 0.85 },
      { d: circleD(x, y, 8.8), fill: '#F472B6' },
      { d: ellipseD(x, y + 1.2, 15.5, 2.2, -22), fill: '#FBBF24' },
    ]),
    ...withWrap(75, 24, 14, (x, y) => [{ d: starD(x, y, 11.5, 3.4, 4, 0), fill: '#FDE047' }]),
    ...withWrap(24, 76, 14, (x, y) => [{ d: starD(x, y, 10.5, 3.2, 4, 15), fill: '#FDE047' }]),
    { d: circleD(50, 14, 1.8), fill: '#FEF08A' },
    { d: circleD(52, 48, 2.1), fill: '#FFFFFF' },
    { d: circleD(12, 52, 1.7), fill: '#C4B5FD' },
    { d: circleD(90, 48, 1.9), fill: '#FEF08A' },
    { d: circleD(50, 88, 1.8), fill: '#C4B5FD' },
  ];
}

// 10) Tropik Yapraklar (Premium)
function buildTropical(): PatternShape[] {
  const mk = (x: number, y: number, s: number, deg: number, col: string, veinCol: string): PatternShape[] => {
    const l = leafD(x, y, s, deg);
    return [
      { d: l.blade, fill: col },
      { d: l.vein, fill: veinCol, opacity: 0.7 },
    ];
  };
  return [
    ...withWrap(25, 26, 20, (x, y) => mk(x, y, 15.5, 32, '#10B981', '#A7F3D0')),
    ...withWrap(75, 76, 20, (x, y) => mk(x, y, 15.5, -148, '#10B981', '#A7F3D0')),
    ...withWrap(75, 25, 18, (x, y) => mk(x, y, 13.5, -38, '#059669', '#6EE7B7')),
    ...withWrap(25, 75, 18, (x, y) => mk(x, y, 13.5, 142, '#059669', '#6EE7B7')),
    ...withWrap(50, 50, 14, (x, y) => mk(x, y, 9.5, 85, '#84CC16', '#ECFCCB')),
    ...withWrap(0, 0, 14, (x, y) => mk(x, y, 9.5, -10, '#84CC16', '#ECFCCB')),
  ];
}

export const PATTERNS: PatternDef[] = [
  // Ücretsiz (5 adet)
  {
    id: 'polka',
    label: 'Puantiye',
    bg: '#FF4757',
    border: '#C22535',
    tileUnits: 74,
    shapes: buildPolka(),
  },
  {
    id: 'gingham',
    label: 'Pötikare',
    bg: '#FFFDF7',
    border: '#D96B18',
    tileUnits: 78,
    shapes: buildGingham(),
  },
  {
    id: 'daisy',
    label: 'Papatyalar',
    bg: '#35CE76',
    border: '#219A54',
    tileUnits: 86,
    shapes: buildDaisy(),
  },
  {
    id: 'stars',
    label: 'Yıldızlar',
    bg: '#2B79F7',
    border: '#1D56B8',
    tileUnits: 84,
    shapes: buildStars(),
  },
  {
    id: 'rainbow',
    label: 'Gökkuşağı',
    bg: '#FF4D5A',
    border: '#7C3AED',
    tileUnits: 82,
    shapes: buildRainbow(),
  },
  // Kilitli / Premium (5 adet)
  {
    id: 'paws',
    label: 'Pati İzleri',
    premium: true,
    bg: '#FFE7C7',
    border: '#B87D4B',
    tileUnits: 86,
    shapes: buildPaws(),
  },
  {
    id: 'argyle',
    label: 'Baklava',
    premium: true,
    bg: '#FEF3C7',
    border: '#0F8A7D',
    tileUnits: 82,
    shapes: buildArgyle(),
  },
  {
    id: 'hearts',
    label: 'Kalpler',
    premium: true,
    bg: '#FFB8D9',
    border: '#C91D5E',
    tileUnits: 84,
    shapes: buildHearts(),
  },
  {
    id: 'galaxy',
    label: 'Galaksi',
    premium: true,
    bg: '#3B1378',
    border: '#23094A',
    tileUnits: 92,
    shapes: buildGalaxy(),
  },
  {
    id: 'tropical',
    label: 'Tropik Yaprak',
    premium: true,
    bg: '#DCFCE7',
    border: '#047857',
    tileUnits: 88,
    shapes: buildTropical(),
  },
];

export function getPattern(id?: string): PatternDef {
  return PATTERNS.find((p) => p.id === id) ?? PATTERNS[0];
}
