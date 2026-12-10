import type { Drawing } from './types';
import cat from './cat';
import jelly from './jelly';
import penguin from './penguin';

export const drawings: Drawing[] = [cat, jelly, penguin];

export const getDrawing = (id: string) => drawings.find((d) => d.id === id);
export type { Drawing } from './types';
