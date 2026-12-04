"use client";
import type { TrackName } from "@laudrohq/sdk/core";
import type { SiteLang } from "@laudrohq/site-kit";
import { sendTrack, usePageView } from "@laudrohq/site-kit/client";
import type { AnchorHTMLAttributes, MouseEvent } from "react";

/** Counts a `page_view` on every client navigation. Put it once in the layout. */
export function PageViewTracker(props: { lang: SiteLang; url?: string; name?: TrackName }) {
  usePageView(props);
  return null;
}

export interface TrackedLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** e.g. `call_tap`, `map_tap`, `booking_provider_tap`. */
  track: TrackName;
  lang: SiteLang;
  trackUrl?: string;
}

/** A plain `<a>` that counts a tap. Use for tel:, map and booking provider links. */
export function TrackedLink({ track, lang, trackUrl, onClick, ...rest }: TrackedLinkProps) {
  return (
    <a
      {...rest}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        sendTrack(track, lang, trackUrl ? { url: trackUrl } : {});
        onClick?.(e);
      }}
    />
  );
}
