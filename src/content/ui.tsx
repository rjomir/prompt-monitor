import React, { useEffect } from 'react';
import browser from 'webextension-polyfill';

import { RUNTIME_MSG } from '../constants/messages';
import { isRuntimeMessage } from '../services/messaging';
import type { ExtensionState } from '../types';

import { Modal } from './components/Modal';
import { DecisionProvider } from './context/decision';
import { ExtensionStateProvider, useReplace } from './context/state';

async function safeRuntimeSendMessage<T = unknown>(message: unknown): Promise<T | undefined> {
  try {
    return (await browser.runtime.sendMessage(message)) as T;
  } catch (err) {
    const msg = (err as Error)?.message || String(err);
    if (
      msg.includes('Extension context invalidated') ||
      msg.includes('The message port closed before a response was received')
    ) {
      return undefined;
    }
    throw err;
  }
}

function StateBridge() {
  const replace = useReplace();

  useEffect(() => {
    let mounted = true;
    (async () => {
      const initial = (await safeRuntimeSendMessage<ExtensionState>({
        type: RUNTIME_MSG.GET_STATE,
      })) as ExtensionState | undefined;
      if (mounted && initial) replace(initial);
    })();

    const onRuntimeMessage = (msg: unknown, _sender: browser.Runtime.MessageSender) => {
      if (!isRuntimeMessage(msg)) return;
      if (msg.type === RUNTIME_MSG.STATE_UPDATED) {
        replace(msg.payload);
      }
    };
    browser.runtime.onMessage.addListener(onRuntimeMessage);
    return () => {
      mounted = false;
      browser.runtime.onMessage.removeListener(onRuntimeMessage);
    };
  }, [replace]);

  return null;
}

export function App() {
  return (
    <DecisionProvider>
      <ExtensionStateProvider>
        <StateBridge />
        <Modal />
      </ExtensionStateProvider>
    </DecisionProvider>
  );
}
