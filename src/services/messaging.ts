import browser from 'webextension-polyfill';

import { RUNTIME_MSG } from '../constants/messages';
import { CHATGPT_URL_PATTERNS } from '../constants/urls';
import type { ExtensionState } from '../types';

export type GetStateMsg = { type: typeof RUNTIME_MSG.GET_STATE };
export type StateUpdatedMsg = { type: typeof RUNTIME_MSG.STATE_UPDATED; payload: ExtensionState };
export type DismissEmailMsg = {
  type: typeof RUNTIME_MSG.DISMISS_EMAIL;
  payload: { canonical: string };
};
export type ScanPayloadMsg = {
  type: typeof RUNTIME_MSG.SCAN_PAYLOAD;
  payload: { body: string; url: string; timestamp: number; pageUrl: string };
};

export type RecordHistoryMsg = {
  type: typeof RUNTIME_MSG.RECORD_HISTORY;
  payload: {
    scanId: string;
    action: 'mask' | 'cancel';
    timestamp: number;
    url: string;
    pageUrl: string;
    emailsCanonical: string[];
    activeCount: number;
  };
};

export type RuntimeMessage =
  | GetStateMsg
  | StateUpdatedMsg
  | DismissEmailMsg
  | ScanPayloadMsg
  | RecordHistoryMsg;

export async function broadcastToChatGptTabs(message: RuntimeMessage) {
  const tabs = await browser.tabs.query({ url: CHATGPT_URL_PATTERNS as unknown as string[] });
  await Promise.all(tabs.map((tab) => tab.id && browser.tabs.sendMessage(tab.id, message)));
}

export function isRuntimeMessage(message: unknown): message is RuntimeMessage {
  if (!message || typeof message !== 'object') return false;
  const messageRecord = message as Record<string, unknown>;
  const messageType = messageRecord.type;
  if (messageType === RUNTIME_MSG.GET_STATE) return true;
  if (messageType === RUNTIME_MSG.STATE_UPDATED) {
    return typeof messageRecord.payload === 'object' && messageRecord.payload !== null;
  }
  if (messageType === RUNTIME_MSG.DISMISS_EMAIL) {
    const payloadRecord = messageRecord.payload as Record<string, unknown> | undefined;
    return !!payloadRecord && typeof payloadRecord.canonical === 'string';
  }
  if (messageType === RUNTIME_MSG.SCAN_PAYLOAD) {
    const payload = messageRecord.payload as Record<string, unknown> | undefined;
    return (
      !!payload &&
      typeof payload.body === 'string' &&
      typeof payload.url === 'string' &&
      typeof payload.timestamp === 'number'
    );
  }
  if (messageType === RUNTIME_MSG.RECORD_HISTORY) {
    const p = messageRecord.payload as Record<string, unknown> | undefined;
    return (
      !!p &&
      typeof p.scanId === 'string' &&
      (p.action === 'mask' || p.action === 'cancel') &&
      Array.isArray(p.emailsCanonical)
    );
  }
  return false;
}
