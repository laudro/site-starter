"use client";
import type { SectionTabsProps } from "./MenuList";
import { nextTabIndex } from "@laudrohq/site-kit";
import { useId, useRef, useState, type KeyboardEvent } from "react";

/** Tabs with roving focus: arrow keys, Home and End move and select. */
export function SectionTabs({ labels, headers, panels, ariaLabel, className }: SectionTabsProps) {
  const [active, setActive] = useState(0);
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const count = labels.length;
  const select = (i: number) => {
    const next = (i + count) % count;
    setActive(next);
    refs.current[next]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const next = nextTabIndex(e.key, i, count);
    if (next === null) return;
    select(next);
    e.preventDefault();
  };
  return (
    <div className={className}>
      {headers?.map((h, i) => (
        <div key={i} hidden={i !== active}>
          {h}
        </div>
      ))}
      <div className="laudro-tabs" role="tablist" aria-label={ariaLabel}>
        {labels.map((label, i) => (
          <button
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            className="laudro-tab"
            id={`${base}-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`${base}-panel-${i}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {label}
          </button>
        ))}
      </div>
      {panels.map((panel, i) => (
        <div
          key={i}
          role="tabpanel"
          id={`${base}-panel-${i}`}
          aria-labelledby={`${base}-tab-${i}`}
          hidden={i !== active}
        >
          {panel}
        </div>
      ))}
    </div>
  );
}
