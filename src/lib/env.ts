/** Public base URL of the site, no trailing slash. */
export function siteUrl(): string {
  return (process.env.SITE_URL ?? "http://localhost:3200").replace(/\/+$/, "");
}
