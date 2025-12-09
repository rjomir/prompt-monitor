import browser from 'webextension-polyfill';

import { EMAIL_REGEX, REPLACEMENT } from '../constants';
import { RUNTIME_MSG } from '../constants/messages';
import { broadcastToChatGptTabs } from '../services/messaging';
import { appendHistory, getState } from '../services/storageService';
import type { DetectionEvent, ExtensionState, HistoryEntry } from '../types';

export type ScanPayload = {
  body: string;
  url: string;
  timestamp: number;
  pageUrl: string;
  conversationId?: string;
};

const processedScanIds = new Set<string>();

export async function handleScanPayload(
  payload: ScanPayload,
  sender: browser.Runtime.MessageSender,
) {
  const { body, timestamp } = payload;

  const uniqueEmails = new Set<string>();
  const emailsInOrder: string[] = [];
  for (const matchResult of body.matchAll(EMAIL_REGEX)) {
    const raw = matchResult[0];
    const canonical = raw.trim().toLowerCase();
    if (!uniqueEmails.has(canonical)) {
      uniqueEmails.add(canonical);
      emailsInOrder.push(canonical);
    }
  }

  const state = await getState();
  const now = Date.now();
  const active = emailsInOrder.filter((emailCanonical) => {
    const dismissalRecord = state.dismissals[emailCanonical];
    return !dismissalRecord || dismissalRecord.expiresAt <= now;
  });

  let replacedBody = body;
  if (emailsInOrder.length > 0 && active.length > 0) {
    replacedBody = body.replace(EMAIL_REGEX, (matchText) => {
      const canonical = matchText.trim().toLowerCase();
      return active.includes(canonical) ? REPLACEMENT : matchText;
    });
  }

  const scanId = crypto.randomUUID();

  const issues = active.map((email) => ({
    email,
    canonical: email,
    firstDetectedAt: timestamp,
    source: 'payload' as const,
  }));

  const latest = await getState();
  const broadcast: ExtensionState = { ...latest, issues };

  try {
    const tabId = sender?.tab?.id;
    if (tabId != null) {
      await browser.tabs.sendMessage(tabId, {
        type: RUNTIME_MSG.STATE_UPDATED,
        payload: broadcast,
      });
    }
  } catch {
    // ignore
  }
  try {
    await broadcastToChatGptTabs({ type: RUNTIME_MSG.STATE_UPDATED, payload: broadcast });
  } catch {
    // ignore
  }

  return {
    ok: true,
    body: replacedBody,
    emailsCanonical: Array.from(uniqueEmails),
    activeEmailsCanonical: active,
    scanId,
    activeCount: active.length,
  } as const;
}

export type RecordHistoryPayload = {
  scanId: string;
  action: 'mask' | 'cancel';
  timestamp: number;
  url: string;
  pageUrl: string;
  emailsCanonical: string[];
  activeCount: number;
  conversationId?: string;
};

export async function handleRecordHistory(payload: RecordHistoryPayload) {
  const { scanId, action, timestamp, url, pageUrl, emailsCanonical, activeCount } = payload;
  if (processedScanIds.has(scanId)) {
    return { ok: true, dedup: true } as const;
  }
  processedScanIds.add(scanId);
  const event: DetectionEvent = {
    id: scanId,
    timestamp,
    emails: emailsCanonical,
    emailsCanonical,
    pageUrl,
    context: { endpoint: url, conversationId: payload.conversationId },
  };
  const entry: HistoryEntry = {
    ...event,
    anonymised: action === 'mask' && activeCount > 0,
    replacedWith: REPLACEMENT,
  };
  if (emailsCanonical.length > 0) {
    await appendHistory(entry);
    try {
      const latest = await getState();
      await broadcastToChatGptTabs({ type: RUNTIME_MSG.STATE_UPDATED, payload: latest });
    } catch {
      // ignore
    }
  }
  return { ok: true } as const;
}
