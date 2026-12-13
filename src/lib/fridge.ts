import * as FileSystem from 'expo-file-system';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

export interface FridgeArtwork {
  id: string;
  drawingId: string;
  name: string;
  dataUri: string;
  magnetColor: string;
  tiltDeg: number;
  createdAt: number;
}

const STORAGE_KEY = 'boyama_fridge_v1';
const FILE_URI = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}fridge_v1.json` : null;
const MAGNET_COLORS = ['#FF5A5F', '#FFD23F', '#38BDF8', '#9B5DE5', '#3DD68C', '#FF9F1C'];
const MAX_ITEMS = 24;

let items: FridgeArtwork[] = [];
let loaded = false;
let pendingFocusFridge = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => fn());
}

async function ensureLoaded() {
  if (loaded) return;
  loaded = true;
  try {
    if (Platform.OS === 'web') {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) items = JSON.parse(raw);
    } else if (FILE_URI) {
      const info = await FileSystem.getInfoAsync(FILE_URI);
      if (info.exists) {
        const raw = await FileSystem.readAsStringAsync(FILE_URI);
        items = JSON.parse(raw);
      }
    }
  } catch {
    items = [];
  }
  emit();
}

async function persist() {
  try {
    const json = JSON.stringify(items);
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, json);
    } else if (FILE_URI) {
      await FileSystem.writeAsStringAsync(FILE_URI, json);
    }
  } catch {
    /* depolama kotası aşılırsa bellek içi devam et */
  }
}

export async function addFridgeArtwork(input: {
  drawingId: string;
  name: string;
  dataUri: string;
}): Promise<FridgeArtwork> {
  await ensureLoaded();
  const idx = items.length;
  const entry: FridgeArtwork = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    drawingId: input.drawingId,
    name: input.name,
    dataUri: input.dataUri,
    magnetColor: MAGNET_COLORS[idx % MAGNET_COLORS.length],
    tiltDeg: Number(((Math.random() * 4 - 2)).toFixed(1)),
    createdAt: Date.now(),
  };
  items = [entry, ...items].slice(0, MAX_ITEMS);
  pendingFocusFridge = true;
  emit();
  await persist();
  return entry;
}

export async function removeFridgeArtwork(id: string): Promise<void> {
  await ensureLoaded();
  items = items.filter((x) => x.id !== id);
  emit();
  await persist();
}

export function consumePendingFridgeFocus(): boolean {
  if (!pendingFocusFridge) return false;
  pendingFocusFridge = false;
  return true;
}

export function useFridgeArtworks(): FridgeArtwork[] {
  const [list, setList] = useState<FridgeArtwork[]>(items);
  useEffect(() => {
    const onChange = () => setList(items);
    listeners.add(onChange);
    ensureLoaded();
    return () => {
      listeners.delete(onChange);
    };
  }, []);
  return list;
}
