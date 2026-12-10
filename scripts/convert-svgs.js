/* raw-svgs -> src/assets/drawings/*.ts dönüştürücü (bağımlılıksız).
 * Çalıştır: node scripts/convert-svgs.js
 * Kurallar:
 *  - fill:none çizgiler            -> "lines" (kilitli, boyanamaz)
 *  - siyah dolgular (gözbebeği)    -> "solids" (kilitli)
 *  - diğer tüm dolgular            -> "regions" (beyaz #FFFFFF, benzersiz id, tıklanabilir)
 *  - stroke'lar tüm bölgelerin üstünde "lines" katmanı olarak çizilir
 *  - kapalı ama fill:none olan, kopyası olmayan path'ler bölgeye yükseltilir
 *  - gölge/blur/arka plan rect'i temizlenir (bu dosyalarda yok, yine de filtrelenir)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'raw-svgs');
const OUT = path.join(ROOT, 'src', 'assets', 'drawings');

const META = {
  cat: { name: 'Kedi', category: 'animals', match: /^cat/ },
  jelly: { name: 'Jöle', category: 'food', match: /^jelly/ },
  penguin: { name: 'Penguen', category: 'animals', match: /^penguin/ },
};

// ---- matris yardımcıları: [a b c d e f]
const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const ID = [1, 0, 0, 1, 0, 0];
function parseTransform(str) {
  let m = ID;
  if (!str) return m;
  const re = /(matrix|translate|scale|rotate)\s*\(([^)]*)\)/g;
  let r;
  while ((r = re.exec(str))) {
    const a = r[2].trim().split(/[\s,]+/).map(Number);
    let t = ID;
    if (r[1] === 'matrix') t = a;
    else if (r[1] === 'translate') t = [1, 0, 0, 1, a[0], a[1] || 0];
    else if (r[1] === 'scale') t = [a[0], 0, 0, a[1] ?? a[0], 0, 0];
    else if (r[1] === 'rotate') {
      const c = Math.cos((a[0] * Math.PI) / 180), s = Math.sin((a[0] * Math.PI) / 180);
      t = [c, s, -s, c, 0, 0];
      if (a.length === 3) t = mul(mul([1, 0, 0, 1, a[1], a[2]], t), [1, 0, 0, 1, -a[1], -a[2]]);
    }
    m = mul(m, t);
  }
  return m;
}
const r4 = (n) => Math.round(n * 10000) / 10000;
const isIdentity = (m) => m.every((v, i) => Math.abs(v - ID[i]) < 1e-9);
const parseStyle = (s = '') =>
  Object.fromEntries(s.split(';').map((p) => p.split(':').map((x) => x.trim())).filter((p) => p.length === 2 && p[0]));
const parseAttrs = (s) => {
  const o = {};
  const re = /([\w:.-]+)\s*=\s*"([^"]*)"/g;
  let r;
  while ((r = re.exec(s))) o[r[1]] = r[2];
  return o;
};
const normColor = (c) => {
  if (!c) return null;
  c = c.toLowerCase();
  if (c === 'none') return 'none';
  if (c === 'black') return '#000000';
  if (c === 'white') return '#ffffff';
  if (/^#[0-9a-f]{3}$/.test(c)) return '#' + c.slice(1).split('').map((x) => x + x).join('');
  return c;
};
const isBlack = (c) => c === '#000000';

function convert(file) {
  const svg = fs.readFileSync(path.join(SRC, file), 'utf8').replace(/<metadata[\s\S]*?<\/metadata\s*>/g, '');
  const viewBox = (svg.match(/viewBox="([^"]+)"/) || [])[1] || '0 0 100 100';
  const re = /<(\/?)(g|path|rect|filter|circle|ellipse)\b([\s\S]*?)(\/?)>/g;
  const stack = [ID];
  const items = [];
  const report = [];
  let r;
  while ((r = re.exec(svg))) {
    const [, close, tag, rest, selfClose] = r;
    if (tag === 'g') {
      if (close) stack.pop();
      else {
        const a = parseAttrs(rest);
        const top = stack[stack.length - 1];
        if (selfClose) continue;
        stack.push(mul(top, parseTransform(a.transform)));
      }
      continue;
    }
    if (close) continue;
    if (tag === 'filter' || tag === 'rect') {
      report.push(`${tag} öğesi temizlendi`);
      continue;
    }
    if (tag !== 'path') continue;
    const a = parseAttrs(rest);
    const st = { ...parseStyle(a.style), ...Object.fromEntries(['fill', 'stroke', 'stroke-width', 'stroke-opacity', 'fill-rule', 'stroke-linejoin', 'stroke-linecap', 'opacity'].filter((k) => a[k] != null).map((k) => [k, a[k]])) };
    if (st.filter) { report.push('filter temizlendi'); }
    const m = mul(stack[stack.length - 1], parseTransform(a.transform));
    const d = (a.d || '').replace(/\s+/g, ' ').trim();
    const fill = normColor(st.fill) ?? '#000000';
    let stroke = normColor(st.stroke) ?? 'none';
    if (st['stroke-opacity'] === '0') stroke = 'none';
    items.push({
      d,
      transform: isIdentity(m) ? undefined : m.map(r4),
      fill,
      stroke,
      strokeWidth: stroke !== 'none' ? Number(st['stroke-width'] || 1) : undefined,
      linejoin: st['stroke-linejoin'],
      linecap: st['stroke-linecap'],
      fillRule: st['fill-rule'] === 'evenodd' ? 'evenodd' : undefined,
      closed: /z\s*$/i.test(d),
      srcId: a.id,
    });
  }

  // yinelenen (aynı d + aynı dönüşüm) fill:none path'leri at
  const key = (i) => i.d + JSON.stringify(i.transform);
  const filledKeys = new Set(items.filter((i) => i.fill !== 'none').map(key));

  const order = []; // z-sıralı { kind: 'region' | 'solid', ... }
  const lines = [];
  const stats = { regions: 0, solids: 0, lines: 0, promoted: 0, dupDropped: 0, openLines: [] };
  let n = 0;
  for (const it of items) {
    const base = { d: it.d, ...(it.transform ? { transform: it.transform } : {}), ...(it.fillRule ? { fillRule: it.fillRule } : {}) };
    if (it.fill === 'none') {
      if (filledKeys.has(key(it))) { stats.dupDropped++; continue; }
      if (it.closed) {
        // kapalı ama içi boş çizgi: bölgeye yükselt
        n++; stats.promoted++; stats.regions++;
        order.push({ kind: 'region', id: `r${n}`, ...base, fill: '#FFFFFF' });
      } else {
        stats.openLines.push(it.srcId);
      }
    } else if (isBlack(it.fill)) {
      stats.solids++;
      order.push({ kind: 'solid', ...base, fill: '#000000' });
    } else {
      n++; stats.regions++;
      order.push({ kind: 'region', id: `r${n}`, ...base, fill: '#FFFFFF' });
    }
    if (it.stroke !== 'none') {
      stats.lines++;
      lines.push({ ...base, stroke: it.stroke === '#000000' ? '#000000' : it.stroke, strokeWidth: it.strokeWidth, ...(it.linejoin ? { linejoin: it.linejoin } : {}), ...(it.linecap ? { linecap: it.linecap } : {}) });
    }
  }
  return { viewBox, order, lines, stats, report };
}

fs.mkdirSync(OUT, { recursive: true });
const ids = [];
const reportLines = [];
for (const file of fs.readdirSync(SRC).filter((f) => f.toLowerCase().endsWith('.svg'))) {
  const id = Object.keys(META).find((k) => META[k].match.test(file.toLowerCase()));
  if (!id) { console.warn('Meta yok, atlandı:', file); continue; }
  const { viewBox, order, lines, stats, report } = convert(file);
  const data = { id, name: META[id].name, category: META[id].category, viewBox, layers: order, lines };
  const src = `// OTOMATİK ÜRETİLDİ: scripts/convert-svgs.js  (kaynak: raw-svgs/${file})\nimport type { Drawing } from './types';\n\nconst drawing: Drawing = ${JSON.stringify(data, null, 2)};\n\nexport default drawing;\n`;
  fs.writeFileSync(path.join(OUT, `${id}.ts`), src);
  ids.push(id);
  reportLines.push(`${file}: ${stats.regions} boyanabilir bölge (${stats.promoted} tanesi kapalı çizgiden yükseltildi), ${stats.solids} kilitli siyah detay, ${stats.lines} çizgi katmanı, ${stats.dupDropped} kopya çizgi atıldı, açık/kapanmayan çizgiler: [${stats.openLines.join(', ')}]${report.length ? ' | ' + report.join(', ') : ''}`);
}
fs.writeFileSync(
  path.join(OUT, 'index.ts'),
  `import type { Drawing } from './types';\n${ids.map((i) => `import ${i} from './${i}';`).join('\n')}\n\nexport const drawings: Drawing[] = [${ids.join(', ')}];\n\nexport const getDrawing = (id: string) => drawings.find((d) => d.id === id);\nexport type { Drawing } from './types';\n`
);
fs.writeFileSync(
  path.join(OUT, 'types.ts'),
  `export type Matrix = [number, number, number, number, number, number];\n\nexport type DrawingCategory = 'animals' | 'food' | 'objects';\n\ninterface Geo {\n  d: string;\n  transform?: Matrix;\n  fillRule?: 'evenodd';\n}\n\n/** Boyanabilir kapalı alan (başlangıç #FFFFFF) veya kilitli siyah detay. */\nexport type Layer =\n  | (Geo & { kind: 'region'; id: string; fill: string })\n  | (Geo & { kind: 'solid'; fill: string });\n\n/** Kilitli dış çizgi. */\nexport interface Line extends Geo {\n  stroke: string;\n  strokeWidth?: number;\n  linejoin?: 'round' | 'miter' | 'bevel';\n  linecap?: 'round' | 'butt' | 'square';\n}\n\nexport interface Drawing {\n  id: string;\n  name: string;\n  category: DrawingCategory;\n  viewBox: string;\n  layers: Layer[];\n  lines: Line[];\n}\n`
);
console.log(reportLines.join('\n'));
