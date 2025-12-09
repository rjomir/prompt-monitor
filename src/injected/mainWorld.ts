import * as __regex__ from '../constants';

(function (regex: typeof __regex__) {
  const DEBUG = false;
  const BRIDGE = {
    DISMISSALS_REQUEST: 'DISMISSALS_REQUEST',
    DISMISSALS_RESPONSE: 'DISMISSALS_RESPONSE',
    SCAN_REQUEST: 'SCAN_REQUEST',
    SCAN_RESPONSE: 'SCAN_RESPONSE',
  } as const;

  type PageBridgeMessage =
    | { __pm: true; type: typeof BRIDGE.DISMISSALS_REQUEST; id: string }
    | { __pm: true; type: typeof BRIDGE.DISMISSALS_RESPONSE; id: string; payload: string[] }
    | {
        __pm: true;
        type: typeof BRIDGE.SCAN_REQUEST;
        id: string;
        payload: { body: string; url: string; timestamp: number; conversationId?: string };
      }
    | {
        __pm: true;
        type: typeof BRIDGE.SCAN_RESPONSE;
        id: string;
        payload:
          | { action: 'mask'; body: string; emailsCanonical: string[] }
          | { action: 'cancel'; emailsCanonical: string[] }
          | { error: string };
      };

  type ScanDecision =
    | { action: 'mask'; body: string; emailsCanonical: string[] }
    | { action: 'cancel'; emailsCanonical: string[] };

  async function scanInServiceWorker(
    body: string,
    url: string,
    conversationId?: string,
  ): Promise<ScanDecision> {
    return new Promise((resolve) => {
      const id = Math.random().toString(36).slice(2);
      function isScanResponseMessage(
        data: unknown,
        expectedId: string,
      ): data is {
        __pm: true;
        type: typeof BRIDGE.SCAN_RESPONSE;
        id: string;
        payload:
          | { action: 'mask'; body: string; emailsCanonical: string[] }
          | { action: 'cancel'; emailsCanonical: string[] }
          | { error: string };
      } {
        if (!data || typeof data !== 'object') return false;
        const rec = data as Record<string, unknown>;
        if (rec.__pm !== true) return false;
        if (rec.type !== BRIDGE.SCAN_RESPONSE) return false;
        if (typeof rec.id !== 'string' || rec.id !== expectedId) return false;
        const payload = rec.payload as any;
        if (payload && payload.error) return true;
        if (payload && payload.action === 'mask' && typeof payload.body === 'string') return true;
        if (payload && payload.action === 'cancel') return true;
        return false;
      }
      function onMsg(ev: MessageEvent) {
        const data = ev.data as any;
        if (isScanResponseMessage(data, id)) {
          window.removeEventListener('message', onMsg as any);
          const p = data.payload as any;
          if (p && p.error) {
            resolve({ action: 'cancel', emailsCanonical: [] });
          } else {
            resolve(p as ScanDecision);
          }
        }
      }
      window.addEventListener('message', onMsg as any);
      const msg: PageBridgeMessage = {
        __pm: true,
        type: BRIDGE.SCAN_REQUEST,
        id,
        payload: { body, url, timestamp: Date.now(), conversationId },
      } as any;
      window.postMessage(msg, '*');
    });
  }

  function isTextual(headers: Headers | undefined): boolean {
    try {
      if (!headers) return true;
      const ct = (headers.get('content-type') || headers.get('Content-Type') || '').toLowerCase();
      if (!ct) return true;
      return ct.includes('json') || ct.includes('text') || ct.includes('x-www-form-urlencoded');
    } catch {
      return true;
    }
  }

  function onChatGptHost(url: URL) {
    return (
      regex.CHATGPT_HOST_RE.test(url.host) ||
      regex.CHAT_OPENAI_HOST_RE.test(url.host) ||
      regex.API_OPENAI_HOST_RE.test(url.host)
    );
  }

  function isPromptEndpoint(url: URL) {
    const path = url.pathname;
    if (regex.API_F_CONVERSATION_RE.test(path)) return true;
    if (regex.API_CONVERSATION_RE.test(path)) return true;
    return regex.API_CONVERSATION_CONTINUE_RE.test(path);
  }

  function extractConversationId(url: URL, bodyText: string): string | undefined {
    try {
      // Try from URL: /backend-api/conversation/{id}/continue
      const m = url.pathname.match(/\/backend-api\/conversation\/([^/]+)\/continue\/?$/);
      if (m && m[1]) return m[1];
    } catch {
      // ignore
    }
    try {
      // Try parse JSON body for conversation_id or conversationId
      const obj = JSON.parse(bodyText);
      const cid = (obj && (obj.conversation_id || obj.conversationId)) as string | undefined;
      if (typeof cid === 'string' && cid) return cid;
    } catch {
      // ignore non-JSON bodies
    }
    return undefined;
  }

  const origFetch = window.fetch.bind(window);

  async function patchedFetch(input: RequestInfo | URL, init?: RequestInit) {
    try {
      const req =
        input instanceof Request
          ? (input as Request)
          : new Request(typeof input === 'string' ? input : (input as URL).toString(), init);
      const url = new URL(req.url, location.href);
      const method = (req.method || init?.method || 'GET').toUpperCase();

      if (method !== 'POST' || !onChatGptHost(url) || !isPromptEndpoint(url)) {
        return origFetch(input, init);
      }

      if (!isTextual(req.headers)) {
        return origFetch(input, init);
      }

      let bodyText: string;
      try {
        const clone = req.clone();
        bodyText = await clone.text();
      } catch {
        bodyText = '';
      }

      if (!bodyText) {
        return origFetch(input, init);
      }
      const conversationId = extractConversationId(url, bodyText);
      const decision = await scanInServiceWorker(bodyText, req.url, conversationId);
      if (decision.action === 'cancel') {
        throw new DOMException('Aborted', 'AbortError');
      }
      const nextReq = new Request(req, { body: decision.body });
      return origFetch(nextReq);
    } catch (e) {
      // If the user chose Cancel, we intentionally throw an AbortError above.
      // Do NOT swallow it here; propagate so the original request is actually rejected.
      // Only fall back to the original fetch for non-cancellation errors.
      if ((e as any)?.name === 'AbortError') {
        throw e;
      }
      if (DEBUG) console.warn('[PM] fetch patch error', e);
      return origFetch(input, init);
    }
  }

  try {
    Object.defineProperty(patchedFetch, 'toString', {
      value: () => 'function fetch() { [native code] }',
    });
  } catch {
    // ignore
  }
  window.fetch = patchedFetch as typeof window.fetch;
})(__regex__);
