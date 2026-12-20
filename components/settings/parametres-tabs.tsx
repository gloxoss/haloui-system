"use client";

import * as React from "react";

export type ParametresTabItem = {
  id: string;
  label: string;
  content: React.ReactNode;
};

export function ParametresTabs({
  tabs,
  defaultTab,
}: {
  tabs: ParametresTabItem[];
  defaultTab?: string;
}) {
  const initialId =
    defaultTab && tabs.some((t) => t.id === defaultTab)
      ? defaultTab
      : tabs[0]?.id || "";
  const [activeId, setActiveId] = React.useState(initialId);

  React.useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (hash && tabs.some((t) => t.id === hash)) {
      setActiveId(hash);
    }
  }, [tabs]);

  const activeTab = tabs.find((t) => t.id === activeId) || tabs[0];

  const handleSelect = (id: string) => {
    setActiveId(id);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${id}`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto pb-0.5">
        <div
          className="clinicos-segmented inline-flex min-w-max"
          role="tablist"
          aria-label="Sections des paramètres"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab?.id === tab.id}
              data-active={activeTab?.id === tab.id}
              onClick={() => handleSelect(tab.id)}
              className="clinicos-segmented-tab motion-press whitespace-nowrap px-3.5"
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div key={activeTab?.id} className="motion-enter space-y-4">
        {activeTab?.content}
      </div>
    </div>
  );
}
