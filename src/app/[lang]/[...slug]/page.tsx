import { PageBlocks } from "@/components/PageBlocks";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { getPage, getSite } from "@/lib/data";
import { langOf } from "@/lib/site-langs";
import { pageMeta } from "@/lib/meta";
import { pageHrefs, pageKeyFromSlug } from "@/lib/routes";

type Props = { params: Promise<{ lang: string; slug: string[] }> };

// Pages render on the first visit and are then cached until a webhook drops their tag.
export function generateStaticParams(): { slug: string[] }[] {
  return [];
}

const PAGE_KEY = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;

/** CMS pages are one segment: `/meist`, `/en/about`. The slug maps to the page key. */
async function keyOf(params: Props["params"]): Promise<string> {
  await langOf(params);
  const { slug } = await params;
  const part = slug.length === 1 ? slug[0] : undefined;
  if (!part || !PAGE_KEY.test(part)) notFound();
  return pageKeyFromSlug(part);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await langOf(params);
  const key = await keyOf(params);
  const [site, page] = await Promise.all([getSite(lang), getPage(key, lang)]);
  if (!page) return {};
  return pageMeta(lang, pageHrefs(key, site), {
    siteName: site.name,
    site,
    title: page.seo.title ?? page.title,
    description: page.seo.description,
  });
}

export default async function CmsPage({ params }: Props) {
  const lang = await langOf(params);
  const key = await keyOf(params);
  const [site, page] = await Promise.all([getSite(lang), getPage(key, lang)]);
  if (!page) notFound();
  return (
    <>
      <SiteHeader site={site} lang={lang} alt={pageHrefs(key, site)} />
      <main>
        <h1>{page.title}</h1>
        <PageBlocks blocks={page.blocks} />
      </main>
      <SiteFooter site={site} />
    </>
  );
}
