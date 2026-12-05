import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { StoredPreferences, WidgetPreferences } from '../types/schema.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const PREFS_FILE = path.join(DATA_DIR, 'preferences.json');

const DEFAULT_PREFERENCES: StoredPreferences = {
  modes: {},
  updatedAt: new Date().toISOString(),
};

async function ensureFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(PREFS_FILE);
  } catch {
    await fs.writeFile(PREFS_FILE, JSON.stringify(DEFAULT_PREFERENCES, null, 2), 'utf-8');
  }
}

export async function readPreferences(): Promise<StoredPreferences> {
  await ensureFile();
  try {
    const raw = await fs.readFile(PREFS_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as StoredPreferences;
    return {
      modes: parsed.modes ?? {},
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return { ...DEFAULT_PREFERENCES, updatedAt: new Date().toISOString() };
  }
}

export async function saveModePreferences(
  modeKey: string,
  prefs: WidgetPreferences
): Promise<StoredPreferences> {
  const current = await readPreferences();
  const deduped: WidgetPreferences = {
    pinned: Array.from(new Set(prefs.pinned)),
    hidden: Array.from(new Set(prefs.hidden)).filter((id) => !prefs.pinned.includes(id)),
  };

  const next: StoredPreferences = {
    modes: {
      ...current.modes,
      [modeKey]: deduped,
    },
    updatedAt: new Date().toISOString(),
  };

  await ensureFile();
  await fs.writeFile(PREFS_FILE, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}
