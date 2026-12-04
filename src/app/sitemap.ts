import { buildSitemap } from "@laudrohq/site-kit";
import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { getLaudro } from "@/lib/laudro";
import { sitemapPaths } from "@/lib/routes";
import { getSiteLangs } from "@/lib/site-langs";

// Keep this equal to `revalidate` in `src/lib/laudro.ts`.
export const revalidate = 600;

// Fixed routes only: the API has no list of CMS pages yet. Add your page keys here.
// While the restaurant is paused, only the home page is listed.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [paused, { defaultLang, served }] = await Promise.all([
    getLaudro()
      ?.site()
      .then((s) => s.status === "paused")
      .catch(() => false),
    getSiteLangs(),
  ]);
  const all = sitemapPaths({ default_lang: defaultLang, languages: served });
  return buildSitemap({
    baseUrl: siteUrl(),
    defaultLang,
    routes: (paused ? all.slice(0, 1) : all).map((p) => ({ paths: p })),
    langs: served,
  });
}
