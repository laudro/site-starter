import type { LunchDayResponse } from "@laudrohq/sdk/core";
import type { ReactNode } from "react";
import {
  capitalize,
  hasLunchOffer,
  lunchDayLabel,
  lunchEmpty,
  lunchIsToday,
  lunchServed,
  priceLabel,
  type SiteLang,
} from "@laudrohq/site-kit";
import { siteDictionary } from "@/lib/site-langs";
import { AllergenList, DietTags } from "./Allergens";

export interface LunchTodayProps {
  lunch: LunchDayResponse;
  lang: SiteLang;
  /** Today in the restaurant time zone; the card shows a "today" pill when the dates match. */
  today?: string;
  /** Heading. Default: the weekday and date ("Kolmapäev, 18.11"). `null` hides it. */
  title?: string | null;
  /** Text on the cut tag. Default: "Päevapakkumine" / "Lunch". */
  tag?: string;
  /** Second line of the empty state, e.g. when the offer is posted. */
  emptyHint?: ReactNode;
  showAllergens?: boolean;
  className?: string;
}

/** The daily lunch card, or the dashed "no lunch today" card. Server component. */
export function LunchToday({
  lunch,
  lang,
  today,
  title,
  tag,
  emptyHint,
  showAllergens = true,
  className,
}: LunchTodayProps) {
  const d = siteDictionary(lang);
  const offer = lunch.offer;
  const isToday = lunchIsToday(lunch.date, today);
  const heading = title === undefined ? lunchDayLabel(lunch.date, lang) : title;
  const served = offer ? lunchServed(offer, lang) : null;
  const hasOffer = hasLunchOffer(lunch);
  const cls = ["laudro-lunch", !hasOffer ? "laudro-lunch--empty" : null, className]
    .filter(Boolean)
    .join(" ");
  if (!offer || !hasOffer) {
    const empty = lunchEmpty(lunch, lang);
    return (
      <section className={cls}>
        <div className="laudro-lunch__inner">
          <p className="laudro-lunch__empty">
            {empty.message}
            {empty.next ? ` ${empty.next}` : null}
          </p>
          {emptyHint ? <p className="laudro-lunch__hint">{emptyHint}</p> : null}
        </div>
      </section>
    );
  }
  return (
    <section className={cls}>
      <div className="laudro-lunch__inner">
        <div className="laudro-lunch__top">
          <span className="laudro-cut-tag">{tag ?? d.lunch}</span>
          {isToday ? (
            <span className="laudro-pill laudro-pill--info">{capitalize(d.today, lang)}</span>
          ) : null}
        </div>
        <div className="laudro-lunch__head">
          {heading ? <h2 className="laudro-lunch__title">{heading}</h2> : null}
          {served ? <p className="laudro-lunch__time">{served}</p> : null}
        </div>
        <ul className="laudro-lunch__items">
          {offer.items.map((item) => (
            <li className="laudro-lunch__item" key={item.id}>
              <div className="laudro-menu__head">
                <span className="laudro-menu__item-name">{item.name}</span>
                <span className="laudro-leader" aria-hidden="true" />
                {priceLabel(item.price, lang) ? (
                  <span className="laudro-menu__price">{priceLabel(item.price, lang)}</span>
                ) : null}
              </div>
              {item.description ? (
                <p className="laudro-menu__item-description">{item.description}</p>
              ) : null}
              <DietTags tags={item.tags} lang={lang} />
              {showAllergens ? <AllergenList allergens={item.allergens} lang={lang} /> : null}
            </li>
          ))}
        </ul>
        {priceLabel(offer.set_price, lang) ? (
          <p className="laudro-lunch__set">
            <span>{d.setPrice}</span>
            <span className="laudro-menu__price">{priceLabel(offer.set_price, lang)}</span>
          </p>
        ) : null}
        {offer.note ? <p className="laudro-lunch__note">{offer.note}</p> : null}
      </div>
    </section>
  );
}
