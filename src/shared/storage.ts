import { ext } from './browser';
import {
  SETTINGS_STORAGE_KEY,
  cloneDefaultSettings,
  normalizeSettings,
  type Settings,
} from './settings';

export async function loadSettings(): Promise<Settings> {
  try {
    const stored = await ext.storage.sync.get(SETTINGS_STORAGE_KEY);
    return normalizeSettings(stored[SETTINGS_STORAGE_KEY]);
  } catch {
    return cloneDefaultSettings();
  }
}

export async function saveSettings(settings: Settings): Promise<Settings> {
  const normalized = normalizeSettings(settings);
  await ext.storage.sync.set({ [SETTINGS_STORAGE_KEY]: normalized });
  return normalized;
}
