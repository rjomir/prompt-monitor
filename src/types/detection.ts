export interface EmailIssue {
  email: string;
  canonical: string;
  firstDetectedAt: number;
  source: 'payload' | 'ui';
}

export interface Dismissal {
  canonical: string;
  dismissedAt: number;
  expiresAt: number;
}

export interface DetectionEvent {
  id: string;
  timestamp: number;
  emails: string[];
  emailsCanonical: string[];
  pageUrl: string;
  context: {
    endpoint: string;
    model?: string;
    conversationId?: string;
  };
}

export interface HistoryEntry extends DetectionEvent {
  anonymised: boolean;
  replacedWith: string;
}

export interface ExtensionState {
  dismissals: Record<string, Dismissal>;
  history: HistoryEntry[];
  issues: EmailIssue[];
}
