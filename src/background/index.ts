import browser from 'webextension-polyfill';

import { REPLACEMENT } from '../constants';
import { RUNTIME_MSG } from '../constants/messages';
import { broadcastToChatGptTabs, isRuntimeMessage } from '../services/messaging';
import { appendHistory, getState, pruneExpired, setState } from '../services/storageService';
import { ExtensionState, HistoryEntry } from '../types';

import { handleRecordHistory, handleScanPayload } from './handlers';

browser.runtime.onInstalled.addListener(() => {
  browser.alarms.create('prune', { periodInMinutes: 15 });
});

if (browser.runtime.onStartup) {
  browser.runtime.onStartup.addListener(async () => {
    await pruneExpired();
  });
}

pruneExpired().catch(() => void 0);

browser.alarms.onAlarm.addListener(async (alarm: browser.Alarms.Alarm) => {
  if (alarm.name === 'prune') await pruneExpired();
});

browser.runtime.onMessage.addListener(
  async (message: unknown, sender: browser.Runtime.MessageSender) => {
    if (!isRuntimeMessage(message)) return;

    if (message?.type === RUNTIME_MSG.SCAN_PAYLOAD) {
      return await handleScanPayload((message as any).payload, sender);
    }

    if (message?.type === RUNTIME_MSG.GET_STATE) {
      const state = await getState();
      return { ...state, issues: [] } satisfies ExtensionState;
    }

    if (message?.type === RUNTIME_MSG.DISMISS_EMAIL) {
      const { canonical } = message.payload as { canonical: string };
      const now = Date.now();
      const expiresAtMs = now + 24 * 60 * 60 * 1000;
      const state = await getState();
      state.dismissals[canonical] = { canonical, dismissedAt: now, expiresAt: expiresAtMs };
      const persisted: ExtensionState = { ...state, issues: [] };
      await setState(persisted);

      const entry: HistoryEntry = {
        id: crypto.randomUUID(),
        timestamp: now,
        emails: [canonical],
        emailsCanonical: [canonical],
        pageUrl: sender?.tab?.url || '',
        context: { endpoint: 'dismiss' },
        anonymised: false,
        replacedWith: REPLACEMENT,
      };
      await appendHistory(entry);
      const latest = await getState();
      await broadcastToChatGptTabs({ type: RUNTIME_MSG.STATE_UPDATED, payload: latest });
      return { ok: true };
    }

    if (message?.type === RUNTIME_MSG.RECORD_HISTORY) {
      return await handleRecordHistory((message as any).payload);
    }
  },
);
