import type { ReactNode } from "react";
import { eventAvailability, eventDateParts, type SiteLang } from "@laudrohq/site-kit";
import { CutPhoto } from "./CutPhoto";

export interface EventCardProps {
  lang: SiteLang;
  /** Start date, `YYYY-MM-DD`. Shown as a month and day badge. */
  date: string;
  title: string;
  /** Weekday, time and price: "Reede 19:00 · Pilet 15 €". */
  meta?: ReactNode;
  /** Alt text of the picture. Without it the card has no picture. */
  imageAlt?: string;
  imageSrc?: string;
  /** Your own image element instead of `imageSrc`. */
  image?: ReactNode;
  /** Free seats; shown as "12 kohta vaba" when set and the event is not sold out. */
  seatsLeft?: number;
  soldOut?: boolean;
  /** A link or button, e.g. `<a className="laudro-button laudro-button--secondary">`. Hidden when sold out. */
  action?: ReactNode;
  /** One-line row: date, title, and the sold out pill. */
  compact?: boolean;
  className?: string;
}

/** Event card: featured with a picture, or a compact row. Server component. */
export function EventCard({
  lang,
  date,
  title,
  meta,
  imageAlt,
  imageSrc,
  image,
  seatsLeft,
  soldOut = false,
  action,
  compact = false,
  className,
}: EventCardProps) {
  const { month, day } = eventDateParts(date, lang);
  const { soldOutLabel, seatsText } = eventAvailability(soldOut, seatsLeft, lang);
  const badge = (
    <div className="laudro-event__date">
      <span className="laudro-event__month">{month}</span>
      <span className="laudro-event__day">{day}</span>
    </div>
  );
  const pill = soldOutLabel ? (
    <span className="laudro-pill laudro-pill--neutral">
      <span className="laudro-pill__dot" aria-hidden="true" />
      {soldOutLabel}
    </span>
  ) : null;
  const cls = (extra?: string) => ["laudro-event", extra, className].filter(Boolean).join(" ");
  if (compact) {
    return (
      <article
        className={cls("laudro-event--compact")}
        data-sold-out={soldOut ? "true" : undefined}
      >
        {badge}
        <div>
          <h3 className="laudro-event__title">{title}</h3>
          {meta ? <p className="laudro-event__meta">{meta}</p> : null}
        </div>
        {pill}
      </article>
    );
  }
  return (
    <article className={cls()} data-sold-out={soldOut ? "true" : undefined}>
      {imageAlt ? (
        <div className="laudro-event__media">
          {imageSrc ? (
            <CutPhoto alt={imageAlt} src={imageSrc} size="flat" />
          ) : image !== undefined ? (
            <CutPhoto alt={imageAlt} size="flat">
              {image}
            </CutPhoto>
          ) : (
            <CutPhoto alt={imageAlt} size="flat" />
          )}
          {badge}
        </div>
      ) : null}
      <div className="laudro-event__body">
        {imageAlt ? null : badge}
        <h3 className="laudro-event__title">{title}</h3>
        {meta ? <p className="laudro-event__meta">{meta}</p> : null}
        <div className="laudro-event__actions">
          {soldOut ? pill : action}
          {seatsText ? <span className="laudro-event__seats">{seatsText}</span> : null}
        </div>
      </div>
    </article>
  );
}
