import type { ReactNode } from "react";

export interface CutPhotoProps {
  /** Alt text. Every photo has one. */
  alt: string;
  /** Plain image URL. For `next/image` or similar pass it as children instead. */
  src?: string;
  /**
   * `large`: 32 px cut on screens from 640 px, 20 px on phones. `small`: 20 px. `flat`: no cut
   * (event cards). Sizes come from `--laudro-cut-lg` and `--laudro-cut-sm`.
   */
  size?: "large" | "small" | "flat";
  caption?: ReactNode;
  /** Your own image element. It fills the frame; give it its own alt text. */
  children?: ReactNode;
  className?: string;
}

/** A photo with one corner cut at 45 degrees, bottom right. Without an image: a brand gradient. */
export function CutPhoto({
  alt,
  src,
  size = "small",
  caption,
  children,
  className,
}: CutPhotoProps) {
  const hasImage = !!src || children !== undefined;
  return (
    <figure className={["laudro-photo", className].filter(Boolean).join(" ")} data-size={size}>
      {hasImage ? (
        <div className="laudro-photo__frame">
          {/* eslint-disable-next-line @next/next/no-img-element -- plain img; pass children to use next/image */}
          {children ?? <img src={src} alt={alt} loading="lazy" />}
        </div>
      ) : (
        <div className="laudro-photo__frame" role="img" aria-label={alt} />
      )}
      {caption ? <figcaption className="laudro-photo__caption">{caption}</figcaption> : null}
    </figure>
  );
}
