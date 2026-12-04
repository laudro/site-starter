import { EventRequestForm } from "@/components/EventRequestForm";
import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { getMainLocation, getPackages, getSite, getToday } from "@/lib/data";
import { type LangParams, textsFor } from "@/lib/lang";
import { langOf, siteMessages } from "@/lib/site-langs";
import { pageMeta } from "@/lib/meta";
import { hrefs } from "@/lib/routes";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const lang = await langOf(params);
  const site = await getSite(lang);
  return pageMeta(lang, hrefs("events", site), {
    siteName: site.name,
    site,
    title: textsFor(lang).eventsTitle,
  });
}

export default async function EventsPage({ params }: LangParams) {
  const lang = await langOf(params);
  const t = textsFor(lang);
  const [site, location, packages, today] = await Promise.all([
    getSite(lang),
    getMainLocation(lang),
    getPackages(lang),
    getToday(),
  ]);
  return (
    <>
      <SiteHeader site={site} lang={lang} alt={hrefs("events", site)} />
      <main>
        <h1>{t.eventsTitle}</h1>
        <p>{t.eventsIntro}</p>
        <EventRequestForm
          lang={lang}
          messages={siteMessages(lang)}
          today={today}
          packages={packages}
          locationId={location?.id}
          phone={site.contact.phone}
        />
      </main>
      <SiteFooter site={site} />
    </>
  );
}
