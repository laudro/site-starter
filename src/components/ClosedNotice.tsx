import type { SiteLang } from "@laudrohq/site-kit";
import { closedCopy } from "@/lib/paused";

/** Shown instead of the site while the restaurant is paused. */
export function ClosedNotice({
  name,
  lang,
  reopenOn,
}: {
  name: string;
  lang: SiteLang;
  reopenOn?: string | null;
}) {
  const { title, reopens } = closedCopy(lang, reopenOn);
  return (
    <main>
      <h1>{name}</h1>
      <p role="status">{title}</p>
      {reopens ? <p>{reopens}</p> : null}
    </main>
  );
}
