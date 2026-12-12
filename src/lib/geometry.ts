/** Çokgen (alt yollar) içinde nokta mı? Çift-tek (even-odd) kuralı. Poly: [x0,y0,x1,y1,...][] */
export function pointInPoly(polys: number[][], x: number, y: number): boolean {
  let inside = false;
  for (const p of polys) {
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

export interface Stroke {
  id: number;
  regionId: string;
  color: string;
  width: number; // görünüm (viewBox) birimi
  opacity: number;
  pts: number[]; // [x0,y0,x1,y1,...]
}

/** Noktalardan yumuşatılmış SVG path verisi. */
export function strokePath(p: number[]): string {
  if (p.length < 4) return `M${p[0]} ${p[1]}L${p[0] + 0.01} ${p[1]}`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) {
    d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  }
  return d + `L${p[p.length - 2]} ${p[p.length - 1]}`;
}
