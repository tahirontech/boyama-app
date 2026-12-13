import * as FileSystem from 'expo-file-system';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import type { StickerStamp, Stroke } from './geometry';

export interface SavedDrawingState {
  drawingId: string;
  previewUri: string;
  fills: Record<string, string>;
  strokes: Stroke[];
  stickers: StickerStamp[];
  updatedAt: number;
}

const STORAGE_KEY = 'boyama_saved_drawings_v1';
const FILE_URI = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}saved_drawings_v1.json` : null;

let store: Record<string, SavedDrawingState> = {};
let loaded = false;
let loadPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

// Web'de modül yüklenir yüklenmez senkron ön-yükleme yap ki kartlar/tuval ilk karede hazır olsun
if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') store = parsed;
    }
    loaded = true;
  } catch {
    store = {};
  }
}

function emit() {
  listeners.forEach((fn) => fn());
}

async function ensureLoaded(): Promise<void> {
  if (loaded) return;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      if (Platform.OS === 'web') {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') store = parsed;
        }
      } else if (FILE_URI) {
        const info = await FileSystem.getInfoAsync(FILE_URI);
        if (info.exists) {
          const raw = await FileSystem.readAsStringAsync(FILE_URI);
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') store = parsed;
        }
      }
    } catch {
      store = {};
    }
    loaded = true;
    emit();
  })();

  return loadPromise;
}

async function persist(): Promise<void> {
  try {
    const json = JSON.stringify(store);
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, json);
    } else if (FILE_URI) {
      await FileSystem.writeAsStringAsync(FILE_URI, json);
    }
  } catch {
    /* depolama kotası aşılırsa bellek içi devam et */
  }
}

/** Tuvalde herhangi bir renk dolgusu, fırça darbesi veya çıkartma var mı kontrol eder. */
export function hasAnyPaint(
  fills: Record<string, string>,
  strokes: Stroke[],
  stickers: StickerStamp[]
): boolean {
  if (strokes.length > 0 || stickers.length > 0) return true;
  return Object.values(fills).some((hex) => typeof hex === 'string' && hex.toUpperCase() !== '#FFFFFF');
}

export async function saveDrawingState(state: SavedDrawingState): Promise<void> {
  await ensureLoaded();
  store = { ...store, [state.drawingId]: state };
  emit();
  await persist();
}

export async function clearDrawingState(drawingId: string): Promise<void> {
  await ensureLoaded();
  if (!(drawingId in store)) return;
  const next = { ...store };
  delete next[drawingId];
  store = next;
  emit();
  await persist();
}

export function getSavedDrawingSync(drawingId: string): SavedDrawingState | undefined {
  return store[drawingId];
}

export async function loadSavedDrawing(drawingId: string): Promise<SavedDrawingState | undefined> {
  await ensureLoaded();
  return store[drawingId];
}

export function useSavedDrawings(): Record<string, SavedDrawingState> {
  const [map, setMap] = useState<Record<string, SavedDrawingState>>(store);
  useEffect(() => {
    const onChange = () => setMap(store);
    listeners.add(onChange);
    ensureLoaded();
    return () => {
      listeners.delete(onChange);
    };
  }, []);
  return map;
}
