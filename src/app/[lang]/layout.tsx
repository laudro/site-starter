import "@/components/styles.css";
import "../globals.css";
import { PageViewTracker } from "@/components/track";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ClosedNotice } from "@/components/ClosedNotice";
import { getSite } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { type LangParams } from "@/lib/lang";
import { langOf, warnUnservedLangs } from "@/lib/site-langs";

// Pages render on the first visit and stay cached until the API webhook revalidates their
// tags. "Today" (hours, lunch) moves on at least every 10 minutes.
// The client in src/lib/laudro.ts uses the same value for its reads.
export const revalidate = 600;

export async function generateStaticParams() {
  // Nothing at build time: the API need not be up during `next build`.
  // The only API read at build: a warning for each language the site does not serve.
  await warnUnservedLangs();
  return [];
}

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const lang = await langOf(params);
  const site = await getSite(lang);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: site.name, template: `%s · ${site.name}` },
    // Demo sites must never be indexed.
    robots: site.status === "live" ? undefined : { index: false, follow: false },
    icons: site.logo ? { icon: site.logo.url } : undefined,
  };
}

export default async function LangLayout({
  children,
  params,
}: LangParams & { children: ReactNode }) {
  const lang = await langOf(params);
  const site = await getSite(lang);
  // Paused: the site call is the only one the API answers. Show the notice, call nothing else.
  if (site.status === "paused") {
    return (
      <html lang={lang}>
        <body>
          <ClosedNotice name={site.name} lang={lang} reopenOn={site.reopen_on} />
        </body>
      </html>
    );
  }
  return (
    <html lang={lang}>
      <body>
        {children}
        <PageViewTracker lang={lang} />
      </body>
    </html>
  );
}
