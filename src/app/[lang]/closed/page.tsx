import type { Metadata } from "next";
import { ClosedNotice } from "@/components/ClosedNotice";
import { getSite } from "@/lib/data";
import { type LangParams } from "@/lib/lang";
import { langOf } from "@/lib/site-langs";

/**
 * The proxy answers this path with 503, and Next adds `<meta name="robots" content="noindex">`
 * to every response above 400. The layout adds its own robots tag when the site is not live, so
 * this page clears it (`robots: null`): one tag, whatever the status.
 */
export const metadata: Metadata = { robots: null };

/** Where the data helpers send a visitor when the restaurant is paused mid-request. */
export default async function ClosedPage({ params }: LangParams) {
  const lang = await langOf(params);
  const site = await getSite(lang);
  return <ClosedNotice name={site.name} lang={lang} reopenOn={site.reopen_on} />;
}
