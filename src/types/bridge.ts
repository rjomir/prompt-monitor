import { BRIDGE_MSG } from '../constants/messages';

export type PageBridgeMessage =
  | { __pm: true; type: typeof BRIDGE_MSG.DISMISSALS_REQUEST; id: string }
  | { __pm: true; type: typeof BRIDGE_MSG.DISMISSALS_RESPONSE; id: string; payload: string[] }
  | {
      __pm: true;
      type: typeof BRIDGE_MSG.SCAN_REQUEST;
      id: string;
      payload: { body: string; url: string; timestamp: number; conversationId?: string };
    }
  | {
      __pm: true;
      type: typeof BRIDGE_MSG.SCAN_RESPONSE;
      id: string;
      payload:
        | { action: 'mask'; body: string; emailsCanonical: string[] }
        | { action: 'cancel'; emailsCanonical: string[] }
        | { error: string };
    };
