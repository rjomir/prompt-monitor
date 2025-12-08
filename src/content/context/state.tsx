import React, { createContext, useContext, useReducer } from 'react';

import type { ExtensionState } from '../../types';

type Action = { type: 'REPLACE'; payload: ExtensionState };

const initialState: ExtensionState = { dismissals: {}, history: [], issues: [] };

function reducer(state: ExtensionState, action: Action): ExtensionState {
  switch (action.type) {
    case 'REPLACE': {
      const incoming = action.payload;
      const incomingIssues = incoming.issues ?? [];
      if (incomingIssues.length > 0 || state.issues.length === 0) {
        return incoming;
      }
      const now = Date.now();
      const filteredIssues = state.issues.filter((issue) => {
        const d = incoming.dismissals[issue.canonical as keyof typeof incoming.dismissals];
        return !d || d.expiresAt <= now;
      });
      return { ...incoming, issues: filteredIssues };
    }
    default:
      return state;
  }
}

const StateCtx = createContext<ExtensionState>(initialState);
const DispatchCtx = createContext<React.Dispatch<Action>>(() => void 0);

export function ExtensionStateProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return (
    <DispatchCtx.Provider value={dispatch}>
      <StateCtx.Provider value={state}>{children}</StateCtx.Provider>
    </DispatchCtx.Provider>
  );
}

export function useReplace() {
  const dispatch = useContext(DispatchCtx);
  return (next: ExtensionState) => dispatch({ type: 'REPLACE', payload: next });
}

export function useIssues() {
  return useContext(StateCtx).issues;
}
export function useDismissals() {
  return useContext(StateCtx).dismissals;
}
export function useHistory() {
  return useContext(StateCtx).history;
}
