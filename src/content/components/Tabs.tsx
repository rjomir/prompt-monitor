import React from 'react';

export type TabKey = 'issues' | 'history';

interface TabsProps {
  active: TabKey;
  onChange: (key: TabKey) => void;
}

export function Tabs({ active, onChange }: TabsProps) {
  const tabs = [
    { key: 'issues' as TabKey, label: 'Issues Found' },
    { key: 'history' as TabKey, label: 'History' },
  ];

  function handleTabClick(e: React.MouseEvent<HTMLButtonElement>) {
    const key = (e.currentTarget.getAttribute('data-key') || 'issues') as TabKey;
    if (key !== active) onChange(key);
  }

  return (
    <div className="pm-tabs" role="tablist" aria-label="Prompt Monitor Tabs">
      {tabs.map((tab) => {
        const selected = active === tab.key;
        const tabId = `pm-tab-${tab.key}`;
        const panelId = `pm-panel-${tab.key}`;
        return (
          <button
            key={tab.key}
            id={tabId}
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            className={`pm-tab${selected ? ' pm-tab--active' : ''}`}
            data-key={tab.key}
            onClick={handleTabClick}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
