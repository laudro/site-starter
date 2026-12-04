import type { HoursKind, LocationHours } from "@laudrohq/sdk/core";
import {
  addDays,
  capitalize,
  closedNoticeText,
  dayRowView,
  describeOpenStatus,
  groupHasDay,
  groupWeeklyDetailed,
  openStatus,
  specialDaysFrom,
  specialRowView,
  splitSpecialDays,
  type SiteLang,
  upcomingDays,
  weekRowLabels,
  weeklyPattern,
} from "@laudrohq/site-kit";
import { siteDictionary } from "@/lib/site-langs";
import { textsFor } from "@/lib/lang";
import { ContactBlock, type ContactBlockProps } from "./ContactBlock";
import { LiveOpenStatus } from "./LiveOpenStatus";

export interface OpeningHoursProps {
  hours: LocationHours;
  lang: SiteLang;
  /** `week`: grouped regular week ("E–R 09:00–22:00"). `days`: the next 7 dates. Default `week`. */
  view?: "week" | "days";
  kind?: HoursKind;
  /** Today in the restaurant time zone (`YYYY-MM-DD`); highlights the row. */
  today?: string;
  /** Show the open-now line rendered on the server (instead of the live status). */
  showStatus?: boolean;
  /** Show special days (holidays, closures) in the range. Default true. */
  showSpecial?: boolean;
  /**
   * `compact`: "E–N 09:00–22:00". `table`: the board look: "E kuni N" with the word for "to",
   * full day names for single days, today highlighted, closed days muted.
   */
  format?: "compact" | "table";
  /** Address, phone and e-mail shown under the hours. */
  contact?: Omit<ContactBlockProps, "className">;
  title?: string | null;
  now?: Date;
  className?: string;
}

/** Opening hours with special days. Server component; no client JS. */
export function OpeningHours({
  hours,
  lang,
  view = "week",
  kind = "open",
  today,
  showStatus = false,
  showSpecial = true,
  format = "compact",
  contact,
  title,
  now,
  className,
}: OpeningHoursProps) {
  const d = siteDictionary(lang);
  const heading = title === undefined ? (kind === "kitchen" ? d.kitchen : d.openingHours) : title;
  const at = now ?? new Date();
  const status = showStatus ? openStatus(hours, at, kind) : null;
  // Closed and special days of the next 30 days: the weekly hours cover the rest.
  const last = today ? addDays(today, 29) : null;
  const specials = showSpecial
    ? specialDaysFrom(hours, kind, today).filter((s) => last === null || s.date <= last)
    : [];
  const live = kind === "open" && !showStatus ? <LiveOpenStatus hours={hours} lang={lang} /> : null;
  const table = format === "table";
  const { closedDates, listed } = splitSpecialDays(specials, table);
  return (
    <section className={["laudro-hours", className].filter(Boolean).join(" ")} data-format={format}>
      {format === "table" ? (
        <div className="laudro-hours__header">
          {heading ? <h2 className="laudro-hours__title">{heading}</h2> : null}
          {status ? (
            <span
              className={`laudro-pill ${status.open ? "laudro-pill--open" : "laudro-pill--closed"}`}
            >
              <span className="laudro-pill__dot" aria-hidden="true" />
              {capitalize(status.open ? d.openNow : d.closedNow, lang)}
            </span>
          ) : null}
          {live}
        </div>
      ) : (
        <>
          {heading ? <h2 className="laudro-hours__title">{heading}</h2> : null}
          {status ? (
            <p className="laudro-hours__status" data-open={status.open ? "true" : "false"}>
              {describeOpenStatus(status, lang, hours.timezone, at)}
            </p>
          ) : null}
          {live}
        </>
      )}
      {view === "week" ? (
        <dl className="laudro-hours__list">
          {groupWeeklyDetailed(weeklyPattern(hours, kind), lang).map((g) => {
            const containsToday = groupHasDay(g, today);
            const row = weekRowLabels(g, lang, table);
            return (
              <div
                className="laudro-hours__row"
                key={g.days}
                data-today={containsToday ? "true" : undefined}
                data-closed={g.closed ? "true" : undefined}
              >
                <dt>{row.days}</dt>
                <dd>{row.hours}</dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <dl className="laudro-hours__list">
          {upcomingDays(hours, today ?? hours.days[1]?.date ?? hours.days[0]?.date ?? "", 7).map(
            (day) => {
              const row = dayRowView(day, kind, lang, today);
              return (
                <div
                  className="laudro-hours__row"
                  key={day.date}
                  data-today={row.isToday ? "true" : undefined}
                  data-special={row.special ? "true" : undefined}
                >
                  <dt>{row.dateLabel}</dt>
                  <dd>
                    {row.label}
                    {row.note !== null ? (
                      <span className="laudro-hours__note"> ({row.note})</span>
                    ) : null}
                  </dd>
                </div>
              );
            },
          )}
        </dl>
      )}
      {view === "week" && closedDates.length > 0 ? (
        <p className="laudro-hours__special">
          <svg className="laudro-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01" />
          </svg>
          <span>{closedNoticeText(closedDates, lang)}</span>
        </p>
      ) : null}
      {view === "week" && listed.length > 0 ? (
        <>
          <h3 className="laudro-hours__subtitle">{textsFor(lang).nextDays}</h3>
          <dl className="laudro-hours__list laudro-hours__list--special">
            {listed.map((s) => {
              const row = specialRowView(s, lang);
              return (
                <div className="laudro-hours__row" key={row.date} data-special="true">
                  <dt>{row.dateLabel}</dt>
                  <dd>
                    {row.label}
                    {row.note !== null ? (
                      <span className="laudro-hours__note"> ({row.note})</span>
                    ) : null}
                  </dd>
                </div>
              );
            })}
          </dl>
        </>
      ) : null}
      {contact ? <ContactBlock {...contact} /> : null}
    </section>
  );
}
