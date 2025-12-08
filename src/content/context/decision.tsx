import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type DecisionData = {
  id: string;
  body: string;
  emailsCanonical: string[];
};

export type DecisionState = {
  pending: boolean;
  data: DecisionData | null;
};

type DecisionContextValue = {
  state: DecisionState;
  resolve: (action: 'mask' | 'cancel') => void;
};

const DecisionCtx = createContext<DecisionContextValue | null>(null);

export function DecisionProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DecisionState>(decisionStore.getState());
  useEffect(() => decisionStore.subscribe(setState), []);
  const value = useMemo<DecisionContextValue>(() => ({ state, resolve: resolveDecision }), [state]);
  return <DecisionCtx.Provider value={value}>{children}</DecisionCtx.Provider>;
}

export function useDecision() {
  const ctx = useContext(DecisionCtx);
  if (!ctx) throw new Error('DecisionProvider missing');
  return ctx;
}

type Listener = (s: DecisionState) => void;
class DecisionStore {
  private state: DecisionState = { pending: false, data: null };
  private resolver: ((v: 'mask' | 'cancel') => void) | null = null;
  private listeners: Set<Listener> = new Set();
  getState() {
    return this.state;
  }
  setState(next: DecisionState) {
    this.state = next;
    this.listeners.forEach((l) => l(this.state));
  }
  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  request(data: DecisionData) {
    this.setState({ pending: true, data });
    return new Promise<'mask' | 'cancel'>((resolve) => {
      this.resolver = resolve;
    });
  }
  resolve(action: 'mask' | 'cancel') {
    const fn = this.resolver;
    this.resolver = null;
    this.setState({ pending: false, data: null });
    if (fn) fn(action);
  }
}

const decisionStore = new DecisionStore();

export function requestDecision(data: DecisionData) {
  return decisionStore.request(data);
}

export function resolveDecision(action: 'mask' | 'cancel') {
  return decisionStore.resolve(action);
}
