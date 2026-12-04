import { alternatesFor, ogLocale, type SiteLang, type SiteLanguages } from "@laudrohq/site-kit";
import type { Metadata } from "next";
import { siteUrl } from "./env";
import { enabledLangs } from "./site-langs";

/** Canonical, hreflang and Open Graph for one page. */
export function pageMeta(
  lang: SiteLang,
  paths: Record<SiteLang, string>,
  m: {
    title?: string;
    description?: string | null;
    siteName: string;
    /** The site: its served languages get `hreflang`, `x-default` is its `default_lang`. */
    site: SiteLanguages;
  },
): Metadata {
  const full = alternatesFor(siteUrl(), paths, lang, m.site.default_lang);
  const on = enabledLangs(m.site);
  const alt = {
    ...full,
    languages: Object.fromEntries(
      Object.entries(full.languages).filter(([k]) => k === "x-default" || on.includes(k)),
    ),
  };
  return {
    title: m.title,
    description: m.description ?? undefined,
    alternates: alt,
    openGraph: {
      type: "website",
      siteName: m.siteName,
      title: m.title ?? m.siteName,
      description: m.description ?? undefined,
      url: alt.canonical,
      locale: ogLocale(lang),
    },
  };
}
