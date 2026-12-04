import { absoluteUrl, restaurantJsonLd } from "@laudrohq/site-kit";
import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { LunchToday } from "@/components/LunchToday";
import { MenuList } from "@/components/MenuList";
import { OpeningHours } from "@/components/OpeningHours";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { TrackedLink } from "@/components/track";
import { getHours, getLunch, getMainLocation, getMenus, getSite, getToday } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { type LangParams, textsFor } from "@/lib/lang";
import { langOf } from "@/lib/site-langs";
import { pageMeta } from "@/lib/meta";
import { href, hrefs } from "@/lib/routes";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const lang = await langOf(params);
  const site = await getSite(lang);
  const loc = await getMainLocation(lang);
  return {
    ...pageMeta(lang, hrefs("home", site), {
      siteName: site.name,
      site,
      description: loc?.address ?? null,
    }),
    title: { absolute: site.name },
  };
}

export default async function HomePage({ params }: LangParams) {
  const lang = await langOf(params);
  const t = textsFor(lang);
  const [site, location, hours, lunch, menus, today] = await Promise.all([
    getSite(lang),
    getMainLocation(lang),
    getHours(lang),
    getLunch(lang),
    getMenus(lang),
    getToday(),
  ]);
  const main = menus.filter((m) => m.kind === "main").slice(0, 1);
  const preview = main.length > 0 ? main : menus.slice(0, 1);
  const phone = site.contact.phone;

  return (
    <>
      <SiteHeader site={site} lang={lang} alt={hrefs("home", site)} />
      <main>
        <section className="hero">
          <h1>{site.name}</h1>
          {location?.address ? <p>{location.address}</p> : null}
          <div className="actions">
            {site.booking_mode === "phone_only" && phone ? (
              <TrackedLink
                className="laudro-button"
                href={`tel:${phone.replace(/\s+/g, "")}`}
                track="call_tap"
                lang={lang}
              >
                {phone}
              </TrackedLink>
            ) : site.booking_mode ? (
              <Link className="laudro-button" href={href("book", lang, site)}>
                {t.heroBook}
              </Link>
            ) : null}
            <Link href={href("menu", lang, site)}>{t.heroMenu}</Link>
          </div>
        </section>

        <div className="grid">
          {hours ? <OpeningHours hours={hours} lang={lang} today={today} /> : null}
          <LunchToday lunch={lunch} lang={lang} today={today} />
        </div>

        {preview.length > 0 ? (
          <section>
            <MenuList menus={preview} lang={lang} showMenuNames />
            <p>
              <Link href={href("menu", lang, site)}>{t.fullMenu}</Link>
            </p>
          </section>
        ) : null}
      </main>
      <SiteFooter site={site} />
      <JsonLd
        data={restaurantJsonLd({
          site,
          location,
          hours,
          url: absoluteUrl(siteUrl(), href("home", lang, site)),
          siteUrl: absoluteUrl(siteUrl(), "/"),
          menuUrl: absoluteUrl(siteUrl(), href("menu", lang, site)),
          image: site.logo?.url,
        })}
      />
    </>
  );
}
