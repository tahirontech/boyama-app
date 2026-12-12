export type Matrix = [number, number, number, number, number, number];

export type DrawingCategory = 'animals' | 'food' | 'objects';

interface Geo {
  d: string;
  transform?: Matrix;
  fillRule?: 'evenodd';
}

/** Boyanabilir kapalı alan (başlangıç #FFFFFF) veya kilitli siyah detay. */
export type Layer =
  | (Geo & { kind: 'region'; id: string; fill: string; poly: number[][] })
  | (Geo & { kind: 'solid'; fill: string; poly: number[][] });

/** Kilitli dış çizgi. */
export interface Line extends Geo {
  stroke: string;
  strokeWidth?: number;
  linejoin?: 'round' | 'miter' | 'bevel';
  linecap?: 'round' | 'butt' | 'square';
}

export interface Drawing {
  id: string;
  name: string;
  category: DrawingCategory;
  viewBox: string;
  layers: Layer[];
  lines: Line[];
}
