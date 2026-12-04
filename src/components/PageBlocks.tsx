import type { PageBlock } from "@laudrohq/sdk/core";
import type { ReactNode } from "react";
import { blockCta, blockHeadingLevel, blockString as str, safeImageSrc } from "@laudrohq/site-kit";

/** Plain text with single line breaks kept. No HTML is ever interpreted. */
function Lines({ text }: { text: string }) {
  const parts = text.split(/\r?\n/);
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 ? <br /> : null}
          {p}
        </span>
      ))}
    </>
  );
}

export interface PageBlocksProps {
  blocks: PageBlock[];
  /** Render image blocks, e.g. with next/image. Default: a plain `<img loading="lazy">`. */
  renderImage?: (img: { src: string; alt: string; width?: number; height?: number }) => ReactNode;
  /** Extra block types: return null to fall back to the built-in renderer. */
  renderBlock?: (block: PageBlock, index: number) => ReactNode | null;
  className?: string;
}

/**
 * CMS page blocks. Known types: `paragraph` (admin editor), `text` (same), `heading`
 * (`level` 2–4), `list` (`items`), `quote`, `image` (`src`/`url`, `alt`), `cta`/`button`
 * (`label`/`text`, `href`). Unknown types are skipped. Text is never parsed as HTML.
 */
export function PageBlocks({ blocks, renderImage, renderBlock, className }: PageBlocksProps) {
  return (
    <div className={["laudro-blocks", className].filter(Boolean).join(" ")}>
      {blocks.map((b, i) => {
        const custom = renderBlock?.(b, i);
        if (custom !== undefined && custom !== null) return <div key={i}>{custom}</div>;
        switch (b.type) {
          case "paragraph":
          case "text": {
            const text = str(b, "text");
            return text ? (
              <p key={i}>
                <Lines text={text} />
              </p>
            ) : null;
          }
          case "heading": {
            const text = str(b, "text");
            if (!text) return null;
            const level = blockHeadingLevel(b);
            if (level === 3) return <h3 key={i}>{text}</h3>;
            if (level === 4) return <h4 key={i}>{text}</h4>;
            return <h2 key={i}>{text}</h2>;
          }
          case "list": {
            const items = (b as { items?: unknown }).items;
            if (!Array.isArray(items)) return null;
            const texts = items.filter((x): x is string => typeof x === "string" && x.length > 0);
            if (texts.length === 0) return null;
            const ordered = (b as { ordered?: unknown }).ordered === true;
            const lis = texts.map((t, j) => <li key={j}>{t}</li>);
            return ordered ? <ol key={i}>{lis}</ol> : <ul key={i}>{lis}</ul>;
          }
          case "quote": {
            const text = str(b, "text");
            const cite = str(b, "cite");
            return text ? (
              <blockquote key={i}>
                <p>
                  <Lines text={text} />
                </p>
                {cite ? <footer>{cite}</footer> : null}
              </blockquote>
            ) : null;
          }
          case "image": {
            const src = safeImageSrc(str(b, "src") ?? str(b, "url"));
            if (!src) return null;
            const alt = str(b, "alt") ?? "";
            const w = (b as { width?: unknown }).width;
            const h = (b as { height?: unknown }).height;
            const caption = str(b, "caption");
            const img = {
              src,
              alt,
              ...(typeof w === "number" ? { width: w } : {}),
              ...(typeof h === "number" ? { height: h } : {}),
            };
            return (
              <figure key={i} className="laudro-blocks__figure">
                {renderImage ? (
                  renderImage(img)
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- plain img; pass renderImage to use next/image
                  <img src={src} alt={alt} loading="lazy" width={img.width} height={img.height} />
                )}
                {caption ? <figcaption>{caption}</figcaption> : null}
              </figure>
            );
          }
          case "cta":
          case "button": {
            const cta = blockCta(b);
            if (!cta) return null;
            const { href, label, external } = cta;
            return (
              <p key={i}>
                <a
                  className="laudro-button"
                  href={href}
                  {...(external ? { rel: "noopener noreferrer" } : {})}
                >
                  {label}
                </a>
              </p>
            );
          }
          default:
            return null;
        }
      })}
    </div>
  );
}
