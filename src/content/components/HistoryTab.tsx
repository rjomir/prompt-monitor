import React from 'react';

import { useDismissals, useHistory } from '../context/state';

export function HistoryTab() {
  const history = useHistory();
  const dismissals = useDismissals();
  const now = Date.now();

  if (!history?.length) {
    return <div className="pm-empty">No history yet.</div>;
  }

  const rows = history.slice(0, 100).flatMap((historyEntry) =>
    historyEntry.emailsCanonical.map((canonicalEmail) => ({
      id: `${historyEntry.id}-${canonicalEmail}`,
      time: historyEntry.timestamp,
      email: canonicalEmail,
      anonymised: historyEntry.anonymised,
    })),
  );

  return (
    <table className="pm-table">
      <thead>
        <tr>
          <th className="pm-col-time">Date/Time</th>
          <th>Email</th>
          <th className="pm-col-status">Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const dismissal = dismissals[row.email];
          const activeDismissal = dismissal && dismissal.expiresAt > now;
          return (
            <tr key={row.id}>
              <td>{new Date(row.time).toLocaleString()}</td>
              <td>
                <span className="pm-chip">{row.email}</span>
                {activeDismissal && (
                  <span
                    className="pm-badge"
                    title={`Dismissed until ${new Date(dismissal.expiresAt).toLocaleString()}`}
                  >
                    dismissed
                  </span>
                )}
              </td>
              <td>{row.anonymised ? 'Anonymised' : 'No change'}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
