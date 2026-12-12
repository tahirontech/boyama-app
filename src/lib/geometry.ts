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

export type StrokeTool = 'marker' | 'gradient' | 'pattern' | 'eraser';

export interface Stroke {
  id: number;
  regionId: string;
  tool: StrokeTool;
  color: string;
  /** Gradyan Fırça için seçili gradyan kimliği */
  gradientId?: string;
  /** Desen Fırçası için seçili desen kimliği */
  patternId?: string;
  /** Görünüm (viewBox) biriminde kalınlık */
  width: number;
  /** Yol noktaları [x0,y0,x1,y1,...] */
  pts: number[];
}

export interface StickerStamp {
  id: number;
  stickerId: string;
  /** Görünüm (viewBox) koordinatlarında merkez nokta */
  x: number;
  y: number;
  /** Görünüm (viewBox) biriminde çap */
  size: number;
  /** Radyan cinsinden rastgele eğim (-15° .. +15°) */
  angle: number;
}
