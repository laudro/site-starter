import {
  localePath,
  routeMap,
  type RouteMap,
  type SiteLang,
  type SiteLanguages,
} from "@laudrohq/site-kit";

/**
 * Public path of each fixed page, without the language prefix. Each page has one path, the same in
 * every language: the default language is at `/`, every other one under `/<code>/` (`/fi/menu`).
 * That is the site kit's default route map (`routeMap`).
 */
export const ROUTES = {
  home: "/",
  menu: "/menu",
  book: "/book",
  events: "/events",
} as const satisfies Record<string, string>;

export type RouteKey = keyof typeof ROUTES;

/** Folder under `app/[lang]/` that renders each route. */
const INTERNAL: Record<RouteKey, string> = {
  home: "",
  menu: "/menu",
  book: "/book",
  events: "/events",
};

const KEYS = Object.keys(ROUTES) as RouteKey[];

/** What the route functions need of the site: `default_lang` and `languages` of `site()`. */
export type RouteSite = SiteLanguages;

/** The route map of the site: every fixed page in every language of `site.languages`. */
export function routesFor(site: RouteSite): RouteMap {
  return routeMap({
    defaultLang: site.default_lang,
    languages: site.languages,
    pages: KEYS.map((key) => ({ key, path: ROUTES[key] })),
  });
}

/** Link to a fixed page: `href("book", "fi", site)` is `/fi/book`; the default language has none. */
export function href(key: RouteKey, lang: SiteLang, site: RouteSite): string {
  return routesFor(site).path(key, lang);
}

/** The page in every language, for the language switcher and hreflang. */
export function hrefs(key: RouteKey, site: RouteSite): Record<SiteLang, string> {
  return routesFor(site).paths(key);
}

/**
 * Public slug of a CMS page, by page key. A key without an entry keeps slug = key. Example:
 * `{ meist: "about" }` serves the page `meist` at `/about` and `/fi/about`.
 */
export type PageSlugs = Record<string, string>;
export const PAGE_SLUGS: PageSlugs = {
  // The demo restaurant has an "about" page with the key `meist`.
  meist: "about",
};

/** The slug a CMS page has. */
export function pageSlug(key: string, map: PageSlugs = PAGE_SLUGS): string {
  return map[key] ?? key;
}

/** The CMS page key behind a slug (the slug itself when it is not mapped). */
export function pageKeyFromSlug(slug: string, map: PageSlugs = PAGE_SLUGS): string {
  for (const [key, s] of Object.entries(map)) {
    if (s === slug) return key;
  }
  return slug;
}

/** A CMS page lives at `/<slug>` and `/<code>/<slug>`. */
export function pageHrefs(
  key: string,
  site: RouteSite,
  map: PageSlugs = PAGE_SLUGS,
): Record<SiteLang, string> {
  return routeMap({
    defaultLang: site.default_lang,
    languages: site.languages,
    pages: [{ key, path: `/${pageSlug(key, map)}` }],
  }).paths(key);
}

/** Paths for the sitemap. */
export function sitemapPaths(site: RouteSite): Record<SiteLang, string>[] {
  const map = routesFor(site);
  return KEYS.map((key) => map.paths(key));
}

/**
 * Where the proxy sends a public path (already without the language prefix). A known path is
 * rewritten to its folder; the folder path of a page whose path differs redirects to it; anything
 * else goes to the CMS catch-all.
 */
export function resolvePublic(
  lang: SiteLang,
  path: string,
  defaultLang: string,
): { rewrite: string } | { redirect: string } {
  for (const key of KEYS) {
    if (ROUTES[key] === path) return { rewrite: `/${lang}${INTERNAL[key]}` };
  }
  for (const key of KEYS) {
    if (INTERNAL[key] !== "" && INTERNAL[key] === path)
      return { redirect: localePath(lang, ROUTES[key], defaultLang) };
  }
  return { rewrite: `/${lang}${path === "/" ? "" : path}` };
}
