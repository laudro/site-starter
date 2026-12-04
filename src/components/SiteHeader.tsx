import type { Site } from "@laudrohq/sdk/core";
import { type SiteLang } from "@laudrohq/site-kit";
import { siteDictionary } from "@/lib/site-langs";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { textsFor } from "@/lib/lang";
import { href } from "@/lib/routes";
import { enabledLangs } from "@/lib/site-langs";

/** Site name, navigation and the language switcher for this page. */
export function SiteHeader({
  site,
  lang,
  alt,
}: {
  site: Site;
  lang: SiteLang;
  alt: Record<SiteLang, string>;
}) {
  const t = textsFor(lang);
  const langs = enabledLangs(site);
  return (
    <header className="site-header">
      <Link href={href("home", lang, site)} className="site-name">
        {site.name}
      </Link>
      <nav aria-label={siteDictionary(lang).mainNav}>
        <ul>
          <li>
            <Link href={href("menu", lang, site)}>{t.nav.menu}</Link>
          </li>
          {site.booking_mode ? (
            <li>
              <Link href={href("book", lang, site)}>{t.nav.book}</Link>
            </li>
          ) : null}
          <li>
            <Link href={href("events", lang, site)}>{t.nav.events}</Link>
          </li>
        </ul>
      </nav>
      {langs.length > 1 ? <LanguageSwitcher current={lang} hrefs={alt} langs={langs} /> : null}
    </header>
  );
}

export function SiteFooter({ site }: { site: Site }) {
  const { address, phone, email } = site.contact;
  return (
    <footer className="site-footer">
      <p>{site.name}</p>
      {address ? <p>{address}</p> : null}
      {phone ? (
        <p>
          <a href={`tel:${phone.replace(/\s+/g, "")}`}>{phone}</a>
        </p>
      ) : null}
      {email ? (
        <p>
          <a href={`mailto:${email}`}>{email}</a>
        </p>
      ) : null}
    </footer>
  );
}
