import React, { useEffect, useState } from 'react';

import { useDecision } from '../context/decision';
import { useIssues } from '../context/state';

import { HistoryTab } from './HistoryTab';
import { IssuesTab } from './IssuesTab';
import { Tabs, TabKey } from './Tabs';

export function Modal() {
  const issues = useIssues();
  const { state: decision, resolve } = useDecision();
  const [tab, setTab] = useState<TabKey>('issues');
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (decision.pending) {
      setOpen(!dismissed);
      return;
    }
    if (!dismissed && issues.length > 0) setOpen(true);
    else setOpen(false);
  }, [issues, decision.pending, dismissed]);

  if (!open) return null;

  const handleClose = () => {
    setDismissed(true);
    setOpen(false);
    if (decision.pending) {
      setTimeout(() => resolve('cancel'));
    }
  };

  const handleCancel = () => {
    setDismissed(true);
    setOpen(false);
    setTimeout(() => resolve('cancel'));
  };

  const handleMask = () => {
    setDismissed(true);
    setOpen(false);
    setTimeout(() => resolve('mask'));
  };

  return (
    <div className="pm-backdrop" role="dialog" aria-modal="true" aria-labelledby="pm-modal-title">
      <div className="pm-modal">
        <div className="pm-header pm-header-row">
          <div id="pm-modal-title" className="pm-header-title">
            Prompt Monitoring
          </div>
          <button className="pm-icon-button" onClick={handleClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="pm-tabs-bar">
          <Tabs active={tab} onChange={setTab} />
        </div>
        <div className="pm-body">
          {tab === 'issues' && (
            <div id="pm-panel-issues" role="tabpanel" aria-labelledby="pm-tab-issues">
              <IssuesTab />
            </div>
          )}
          {tab === 'history' && (
            <div id="pm-panel-history" role="tabpanel" aria-labelledby="pm-tab-history">
              <HistoryTab />
            </div>
          )}
        </div>
        {decision.pending && (
          <div className="pm-footer">
            <div className="pm-actions">
              <button
                type="button"
                className="pm-button pm-button--secondary"
                onClick={handleCancel}
              >
                Cancel
              </button>
              <button type="button" className="pm-button pm-button--primary" onClick={handleMask}>
                Mask and Send
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
