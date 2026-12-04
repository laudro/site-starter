"use client";
import type { HoursKind, LocationHours } from "@laudrohq/sdk/core";
import { useEffect, useState } from "react";
import { describeOpenStatus, openStatus, type SiteLang } from "@laudrohq/site-kit";

export interface LiveOpenStatusProps {
  hours: Pick<LocationHours, "days" | "timezone">;
  lang: SiteLang;
  kind?: HoursKind;
  className?: string;
}

function compute(p: LiveOpenStatusProps) {
  const now = new Date();
  const s = openStatus(p.hours, now, p.kind);
  return { open: s.open, text: describeOpenStatus(s, p.lang, p.hours.timezone, now) };
}

/**
 * "Open until 22:00" computed in the browser and refreshed every minute, so a cached page
 * never shows a stale open/closed state. The API data carries UTC offsets; no time zone maths.
 */
export function LiveOpenStatus(props: LiveOpenStatusProps) {
  const [state, setState] = useState(() => compute(props));
  const { hours, lang, kind } = props;
  useEffect(() => {
    const tick = () => setState(compute({ hours, lang, ...(kind ? { kind } : {}) }));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [hours, lang, kind]);
  return (
    <p
      className={["laudro-open", props.className].filter(Boolean).join(" ")}
      data-open={state.open ? "true" : "false"}
      suppressHydrationWarning
    >
      <span className="laudro-open__dot" aria-hidden="true" />
      <span suppressHydrationWarning>{state.text}</span>
    </p>
  );
}
