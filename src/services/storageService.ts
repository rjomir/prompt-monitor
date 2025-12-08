import browser from 'webextension-polyfill';

import { STORAGE_KEYS } from '../constants/storageKeys';
import { ExtensionState, HistoryEntry } from '../types';

export async function getState(): Promise<ExtensionState> {
  const obj = await browser.storage.local.get(STORAGE_KEYS.STATE);
  const loaded = (obj[STORAGE_KEYS.STATE] as ExtensionState) ?? null;
  if (!loaded) {
    return { dismissals: {}, history: [], issues: [] };
  }
  return loaded;
}

export async function setState(next: ExtensionState): Promise<void> {
  await browser.storage.local.set({ [STORAGE_KEYS.STATE]: next });
}

export async function appendHistory(entry: HistoryEntry) {
  const state = await getState();
  state.history.unshift(entry);
  await setState(state);
}

export async function pruneExpired() {
  const state = await getState();
  const now = Date.now();
  for (const [k, v] of Object.entries(state.dismissals)) {
    if (v.expiresAt <= now) delete state.dismissals[k];
  }
  await setState(state);
}
