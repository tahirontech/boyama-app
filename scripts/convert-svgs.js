/* raw-svgs -> src/assets/drawings/*.ts dÃ¶nÃ¼ÅtÃ¼rÃ¼cÃ¼ (baÄÄ±mlÄ±lÄ±ksÄ±z).
 * ÃalÄ±ÅtÄ±r: node scripts/convert-svgs.js
 * Kurallar:
 *  - fill:none Ã§izgiler            -> "lines" (kilitli, boyanamaz)
 *  - siyah dolgular (gÃ¶zbebeÄi)    -> "solids" (kilitli)
 *  - diÄer tÃ¼m dolgular            -> "regions" (beyaz #FFFFFF, benzersiz id, tÄ±klanabilir)
 *  - stroke'lar tÃ¼m bÃ¶lgelerin Ã¼stÃ¼nde "lines" katmanÄ± olarak Ã§izilir
 *  - kapalÄ± ama fill:none olan, kopyasÄ± olmayan path'ler bÃ¶lgeye yÃ¼kseltilir
 *  - gÃ¶lge/blur/arka plan rect'i temizlenir (bu dosyalarda yok, yine de filtrelenir)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'raw-svgs');
const OUT = path.join(ROOT, 'src', 'assets', 'drawings');

const META = {
  cat: { name: 'Kedi', category: 'animals', match: /^cat/, lock: ['path3185', 'path3197'] }, // göz parlamalarý kilitli
  jelly: { name: 'JÃ¶le', category: 'food', match: /^jelly/ },
  penguin: { name: 'Penguen', category: 'animals', match: /^penguin/ },
};

// ---- matris yardÄ±mcÄ±larÄ±: [a b c d e f]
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

// ---- path'i düz çokgenlere çevir (görünüm uzayýnda, dönüþüm uygulanmýþ) -> isabet testi için
function arcPoints(x1, y1, rx, ry, phi, fa, fs, x2, y2, push) {
  if (rx === 0 || ry === 0) { push(x2, y2); return; }
  rx = Math.abs(rx); ry = Math.abs(ry);
  const p = (phi * Math.PI) / 180, cp = Math.cos(p), sp = Math.sin(p);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const x1p = cp * dx + sp * dy, y1p = -sp * dx + cp * dy;
  const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lam > 1) { const s = Math.sqrt(lam); rx *= s; ry *= s; }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  let co = Math.sqrt(Math.max(0, num / den));
  if (fa === fs) co = -co;
  const cxp = (co * rx * y1p) / ry, cyp = (-co * ry * x1p) / rx;
  const cx = cp * cxp - sp * cyp + (x1 + x2) / 2, cy = sp * cxp + cp * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const th1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dth = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!fs && dth > 0) dth -= 2 * Math.PI;
  else if (fs && dth < 0) dth += 2 * Math.PI;
  const n = Math.max(8, Math.ceil(Math.abs(dth) / (Math.PI / 16)));
  for (let k = 1; k <= n; k++) {
    const t = th1 + (dth * k) / n, ex = rx * Math.cos(t), ey = ry * Math.sin(t);
    push(cp * ex - sp * ey + cx, sp * ex + cp * ey + cy);
  }
}
function flatten(d, m) {
  const toks = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) || [];
  const subs = [];
  let cur = null, i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, lc = null, lq = null;
  const num = () => parseFloat(toks[i++]);
  const add = (px, py) => cur.push(r1(m[0] * px + m[2] * py + m[4]), r1(m[1] * px + m[3] * py + m[5]));
  const ensure = () => { if (!cur) { cur = []; subs.push(cur); add(x, y); } };
  const cubic = (x0, y0, a, b, c2, d2, e, f) => {
    for (let k = 1; k <= 16; k++) {
      const t = k / 16, u = 1 - t;
      add(u*u*u*x0 + 3*u*u*t*a + 3*u*t*t*c2 + t*t*t*e, u*u*u*y0 + 3*u*u*t*b + 3*u*t*t*d2 + t*t*t*f);
    }
  };
  const quad = (x0, y0, a, b, e, f) => {
    for (let k = 1; k <= 12; k++) {
      const t = k / 12, u = 1 - t;
      add(u*u*x0 + 2*u*t*a + t*t*e, u*u*y0 + 2*u*t*b + t*t*f);
    }
  };
  while (i < toks.length) {
    if (/[a-zA-Z]/.test(toks[i])) cmd = toks[i++];
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    const ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === 'Z') { x = sx; y = sy; cur = null; lc = lq = null; continue; }
    if (C === 'M') {
      x = num() + ox; y = num() + oy; sx = x; sy = y;
      cur = []; subs.push(cur); add(x, y);
      cmd = rel ? 'l' : 'L'; lc = lq = null; continue;
    }
    ensure();
    if (C === 'L') { x = num() + ox; y = num() + oy; add(x, y); lc = lq = null; }
    else if (C === 'H') { x = num() + ox; add(x, y); lc = lq = null; }
    else if (C === 'V') { y = num() + oy; add(x, y); lc = lq = null; }
    else if (C === 'C') {
      const a = num() + ox, b = num() + oy, c2 = num() + ox, d2 = num() + oy, e = num() + ox, f = num() + oy;
      cubic(x, y, a, b, c2, d2, e, f); lc = [c2, d2]; lq = null; x = e; y = f;
    } else if (C === 'S') {
      const a = lc ? 2 * x - lc[0] : x, b = lc ? 2 * y - lc[1] : y;
      const c2 = num() + ox, d2 = num() + oy, e = num() + ox, f = num() + oy;
      cubic(x, y, a, b, c2, d2, e, f); lc = [c2, d2]; lq = null; x = e; y = f;
    } else if (C === 'Q') {
      const a = num() + ox, b = num() + oy, e = num() + ox, f = num() + oy;
      quad(x, y, a, b, e, f); lq = [a, b]; lc = null; x = e; y = f;
    } else if (C === 'T') {
      const a = lq ? 2 * x - lq[0] : x, b = lq ? 2 * y - lq[1] : y;
      const e = num() + ox, f = num() + oy;
      quad(x, y, a, b, e, f); lq = [a, b]; lc = null; x = e; y = f;
    } else if (C === 'A') {
      const rx = num(), ry = num(), phi = num(), fa = num(), fs = num();
      const e = num() + ox, f = num() + oy;
      arcPoints(x, y, rx, ry, phi, fa, fs, e, f, add); x = e; y = f; lc = lq = null;
    } else { i++; }
  }
  return subs.filter((s) => s.length >= 6);
}
const r1 = (n) => Math.round(n * 10) / 10;
function convert(file, lock = []) {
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
      report.push(`${tag} Ã¶Äesi temizlendi`);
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
      m,
    });
  }

  // yinelenen (aynÄ± d + aynÄ± dÃ¶nÃ¼ÅÃ¼m) fill:none path'leri at
  const key = (i) => i.d + JSON.stringify(i.transform);
  const filledKeys = new Set(items.filter((i) => i.fill !== 'none').map(key));

  const order = []; // z-sÄ±ralÄ± { kind: 'region' | 'solid', ... }
  const lines = [];
  const stats = { regions: 0, solids: 0, lines: 0, promoted: 0, dupDropped: 0, openLines: [] };
  let n = 0;
  for (const it of items) {
    const base = { d: it.d, ...(it.transform ? { transform: it.transform } : {}), ...(it.fillRule ? { fillRule: it.fillRule } : {}) };
    if (it.fill === 'none') {
      if (filledKeys.has(key(it))) { stats.dupDropped++; continue; }
      if (it.closed) {
        // kapalÄ± ama iÃ§i boÅ Ã§izgi: bÃ¶lgeye yÃ¼kselt
        n++; stats.promoted++; stats.regions++;
        order.push({ kind: 'region', id: `r${n}`, ...base, fill: '#FFFFFF', poly: flatten(it.d, it.m) });
      } else {
        stats.openLines.push(it.srcId);
      }
    } else if (lock.includes(it.srcId)) {
      stats.solids++;
      order.push({ kind: 'solid', ...base, fill: it.fill.toUpperCase(), poly: flatten(it.d, it.m) });
    } else if (isBlack(it.fill)) {
      stats.solids++;
      order.push({ kind: 'solid', ...base, fill: '#000000', poly: flatten(it.d, it.m) });
    } else {
      n++; stats.regions++;
      order.push({ kind: 'region', id: `r${n}`, ...base, fill: '#FFFFFF', poly: flatten(it.d, it.m) });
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
  if (!id) { console.warn('Meta yok, atlandÄ±:', file); continue; }
  const { viewBox, order, lines, stats, report } = convert(file, META[id].lock);
  const data = { id, name: META[id].name, category: META[id].category, viewBox, layers: order, lines };
  const src = `// OTOMATÄ°K ÃRETÄ°LDÄ°: scripts/convert-svgs.js  (kaynak: raw-svgs/${file})\nimport type { Drawing } from './types';\n\nconst drawing: Drawing = ${JSON.stringify(data, null, 2)};\n\nexport default drawing;\n`;
  fs.writeFileSync(path.join(OUT, `${id}.ts`), src);
  ids.push(id);
  reportLines.push(`${file}: ${stats.regions} boyanabilir bÃ¶lge (${stats.promoted} tanesi kapalÄ± Ã§izgiden yÃ¼kseltildi), ${stats.solids} kilitli siyah detay, ${stats.lines} Ã§izgi katmanÄ±, ${stats.dupDropped} kopya Ã§izgi atÄ±ldÄ±, aÃ§Ä±k/kapanmayan Ã§izgiler: [${stats.openLines.join(', ')}]${report.length ? ' | ' + report.join(', ') : ''}`);
}
fs.writeFileSync(
  path.join(OUT, 'index.ts'),
  `import type { Drawing } from './types';\n${ids.map((i) => `import ${i} from './${i}';`).join('\n')}\n\nexport const drawings: Drawing[] = [${ids.join(', ')}];\n\nexport const getDrawing = (id: string) => drawings.find((d) => d.id === id);\nexport type { Drawing } from './types';\n`
);
fs.writeFileSync(
  path.join(OUT, 'types.ts'),
  `export type Matrix = [number, number, number, number, number, number];\n\nexport type DrawingCategory = 'animals' | 'food' | 'objects';\n\ninterface Geo {\n  d: string;\n  transform?: Matrix;\n  fillRule?: 'evenodd';\n}\n\n/** Boyanabilir kapalÄ± alan (baÅlangÄ±Ã§ #FFFFFF) veya kilitli siyah detay. */\nexport type Layer =\n  | (Geo & { kind: 'region'; id: string; fill: string; poly: number[][] })\n  | (Geo & { kind: 'solid'; fill: string; poly: number[][] });\n\n/** Kilitli dÄ±Å Ã§izgi. */\nexport interface Line extends Geo {\n  stroke: string;\n  strokeWidth?: number;\n  linejoin?: 'round' | 'miter' | 'bevel';\n  linecap?: 'round' | 'butt' | 'square';\n}\n\nexport interface Drawing {\n  id: string;\n  name: string;\n  category: DrawingCategory;\n  viewBox: string;\n  layers: Layer[];\n  lines: Line[];\n}\n`
);
console.log(reportLines.join('\n'));
