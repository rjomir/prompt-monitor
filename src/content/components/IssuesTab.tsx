import React from 'react';
import browser from 'webextension-polyfill';

import { RUNTIME_MSG } from '../../constants/messages';
import { useIssues, useDismissals } from '../context/state';

import { EmailChip } from './EmailChip';

export function IssuesTab() {
  const issues = useIssues();
  const dismissals = useDismissals();
  if (!issues?.length) return <div className="pm-empty">No active issues.</div>;

  async function safeDismiss(canonical: string) {
    try {
      await browser.runtime.sendMessage({
        type: RUNTIME_MSG.DISMISS_EMAIL,
        payload: { canonical },
      });
    } catch (err) {
      const msg = (err as Error)?.message || String(err);
      if (
        msg.includes('Extension context invalidated') ||
        msg.includes('The message port closed before a response was received')
      ) {
        return;
      }
      console.warn('Failed to dismiss email:', err);
    }
  }

  const isDismissActive = (canonical: string) => {
    const dismissal = dismissals[canonical];
    return Boolean(dismissal && dismissal.expiresAt > Date.now());
  };

  const getDismissTitle = (canonical: string) => {
    const dismissal = dismissals[canonical];
    if (dismissal && dismissal.expiresAt > Date.now()) {
      const ms = dismissal.expiresAt - Date.now();
      const mins = Math.ceil(ms / 60000);
      return `Dismissed for ${mins} more minute${mins === 1 ? '' : 's'}`;
    }
    return 'Dismiss this email for 24 hours';
  };

  const handleDismissClick = async (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    const canonical = e.currentTarget.getAttribute('data-canonical');
    if (!canonical) return;
    if (isDismissActive(canonical)) return;
    await safeDismiss(canonical);
  };

  return (
    <table className="pm-table">
      <thead>
        <tr>
          <th>Email</th>
          <th className="pm-col-action">Action</th>
        </tr>
      </thead>
      <tbody>
        {issues.map((issue) => (
          <tr key={issue.canonical}>
            <td>
              <EmailChip email={issue.email} />
            </td>
            <td className="pm-cell-right">
              <button
                type="button"
                className={`pm-link${isDismissActive(issue.canonical) ? ' pm-link--disabled' : ''}`}
                title={getDismissTitle(issue.canonical)}
                data-canonical={issue.canonical}
                onClick={handleDismissClick}
                disabled={isDismissActive(issue.canonical)}
              >
                Dismiss
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
