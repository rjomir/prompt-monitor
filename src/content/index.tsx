import picoCss from '@picocss/pico/css/pico.min.css?raw';
import React from 'react';
import { createRoot } from 'react-dom/client';
import browser from 'webextension-polyfill';

import { RUNTIME_MSG, BRIDGE_MSG } from '../constants/messages';
import { injectScript } from '../injected/injector';
import promptCss from '../styles.css?raw';
import type { ExtensionState } from '../types';
import type { PageBridgeMessage } from '../types/bridge';

import { requestDecision } from './context/decision';
import { App } from './ui';

if (!window.__PM_MAINWORLD_INJECTED__) {
  injectScript(browser.runtime.getURL('injected/mainWorld.js'));
  window.__PM_MAINWORLD_INJECTED__ = true;
}

let host = document.getElementById('pm-root-host') as HTMLElement | null;
if (!host) {
  host = document.createElement('div');
  host.id = 'pm-root-host';
  document.documentElement.appendChild(host);
}
const shadow = (host.shadowRoot as ShadowRoot) || host.attachShadow({ mode: 'open' });

if (!shadow.querySelector('style[data-pm="pico"]')) {
  const pico = document.createElement('style');
  pico.setAttribute('data-pm', 'pico');
  pico.textContent = picoCss as unknown as string;
  shadow.appendChild(pico);
}

if (!shadow.querySelector('style[data-pm="prompt-modal"]')) {
  const style = document.createElement('style');
  style.setAttribute('data-pm', 'prompt-modal');
  style.textContent = promptCss as unknown as string;
  shadow.appendChild(style);
}

let mount = shadow.querySelector('#pm-react-root') as HTMLDivElement | null;
if (!mount) {
  mount = document.createElement('div');
  mount.id = 'pm-react-root';
  shadow.appendChild(mount);
}

createRoot(mount).render(<App />);
async function safeRuntimeSendMessage<T = unknown>(message: unknown): Promise<T | undefined> {
  try {
    return (await browser.runtime.sendMessage(message)) as T;
  } catch (err) {
    const msg = (err as Error)?.message || String(err);
    if (msg.includes('Extension context invalidated')) {
      return undefined;
    }
    if (msg.includes('The message port closed before a response was received')) {
      return undefined;
    }
    throw err;
  }
}

const processedScanIds = new Set<string>();

window.addEventListener('message', async (event: MessageEvent<PageBridgeMessage>) => {
  if (!event.data || !event.data.__pm) return;
  if (event.data.type === BRIDGE_MSG.SCAN_REQUEST) {
    const { id, payload } = event.data as any;
    const res = await safeRuntimeSendMessage<
      | {
          ok: true;
          body: string;
          emailsCanonical: string[];
          activeEmailsCanonical: string[];
          scanId: string;
          activeCount: number;
        }
      | { ok?: false; error?: string }
    >({
      type: RUNTIME_MSG.SCAN_PAYLOAD,
      payload: { ...payload, pageUrl: window.location.href },
    });
    if (res && 'body' in res) {
      const { emailsCanonical, activeEmailsCanonical, scanId, activeCount } = res as any;
      const decide = async () => {
        if ((activeEmailsCanonical?.length || 0) > 0) {
          return await requestDecision({ id, body: res.body as string, emailsCanonical });
        }
        return 'mask' as const;
      };
      const action = await decide();
      if (scanId && !processedScanIds.has(scanId)) {
        processedScanIds.add(scanId);
        await safeRuntimeSendMessage({
          type: RUNTIME_MSG.RECORD_HISTORY,
          payload: {
            scanId,
            action,
            timestamp: payload.timestamp,
            url: payload.url,
            pageUrl: payload.pageUrl ?? window.location.href,
            emailsCanonical,
            activeCount,
            conversationId: payload.conversationId,
          },
        });
      }
      const finalBody: string = res.body as string;
      const payloadOut =
        action === 'mask'
          ? ({ action: 'mask', body: finalBody, emailsCanonical } as const)
          : ({ action: 'cancel', emailsCanonical } as const);
      window.postMessage(
        { __pm: true, type: BRIDGE_MSG.SCAN_RESPONSE, id, payload: payloadOut },
        '*',
      );
    } else {
      window.postMessage(
        { __pm: true, type: BRIDGE_MSG.SCAN_RESPONSE, id, payload: { error: 'scan_failed' } },
        '*',
      );
    }
  }
  if (event.data.type === BRIDGE_MSG.DISMISSALS_REQUEST) {
    const state = await safeRuntimeSendMessage<ExtensionState>({ type: RUNTIME_MSG.GET_STATE });
    const list = Object.keys((state?.dismissals as Record<string, unknown>) ?? {});
    window.postMessage(
      { __pm: true, type: BRIDGE_MSG.DISMISSALS_RESPONSE, id: event.data.id, payload: list },
      '*',
    );
  }
});
