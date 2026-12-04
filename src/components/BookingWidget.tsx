"use client";
import type { BookingLocation } from "@laudrohq/sdk/core";
import { BookingRequestCreate, type RequestCreated } from "@laudrohq/sdk/forms";
import { useId, useState } from "react";
import {
  bookingDayCount,
  bookingDays,
  bookingPayload,
  bookingSlots,
  clampParty,
  initialParty,
  partyLimits,
  dictionary,
  type PackFile,
  type SiteLang,
} from "@laudrohq/site-kit";
import { useLaudroForm } from "@laudrohq/site-kit/client";
import { Field, FormFooter, Honeypot, int, SentNotice, text } from "./form-core";

export interface BookingSlot {
  /** `HH:MM`. */
  time: string;
  /** Full: shown crossed out and not selectable. */
  full?: boolean;
}

export interface BookingWidgetProps {
  lang: SiteLang;
  /** The site's own words for this language (`siteMessages(lang)`): plain JSON, so `src/messages` overrides show. */
  messages?: PackFile;
  /** Today in the restaurant time zone (`YYYY-MM-DD`), from the server. */
  today: string;
  /** Booking settings of the location from `rb.booking()`. */
  booking?: BookingLocation | null;
  /** Times for the chosen date. Without them a plain time field is shown. */
  slots?: BookingSlot[];
  /** How many day buttons to show, from today. Default 4. */
  days?: number;
  /** Site route that calls `rb.bookingRequests.create`. Default `/api/booking`. */
  action?: string;
  /** Site route that returns `{ t }`. Default `/api/form-token`. */
  tokenUrl?: string;
  /** Called when the guest changes the date or party size, so the site can load new slots. */
  onChange?: (selection: { date: string; partySize: number }) => void;
  onSent?: (r: RequestCreated) => void;
  className?: string;
}

/**
 * Booking widget: party size stepper, day buttons, time slots, name and phone. It sends through
 * the same site route and form token as `BookingForm` (`useLaudroForm`), so the secret stays on the
 * server.
 */
export function BookingWidget({
  lang,
  messages,
  today,
  booking,
  slots,
  days = 4,
  action = "/api/booking",
  tokenUrl = "/api/form-token",
  onChange,
  onSent,
  className,
}: BookingWidgetProps) {
  const idPrefix = useId();
  const { min: minParty, max: maxParty } = partyLimits(booking);
  const [party, setParty] = useState(initialParty(minParty, maxParty));
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const dayCount = bookingDayCount(days, booking?.max_days_ahead);
  const {
    d: kitWords,
    status,
    errors,
    message,
    onSubmit,
    reset,
    formRef,
    warmToken,
  } = useLaudroForm({
    action,
    tokenUrl,
    lang,
    schema: BookingRequestCreate,
    phone: booking?.phone ?? null,
    ...(onSent ? { onSent } : {}),
    build: (fd) =>
      bookingPayload(booking?.location_id, {
        date: text(fd, "date"),
        time: text(fd, "time"),
        party_size: int(fd, "party_size"),
        name: text(fd, "name"),
        phone: text(fd, "phone"),
      }),
  });
  const d = messages ? dictionary(lang, messages) : kitWords;
  if (status === "sent") {
    return (
      <SentNotice
        text={booking?.confirm_text ?? d.form.bookingSent}
        again={d.form.sendAnother}
        onAgain={() => {
          setTime("");
          reset();
        }}
      />
    );
  }
  const changeParty = (next: number) => {
    const n = clampParty(next, minParty, maxParty);
    setParty(n);
    onChange?.({ date, partySize: n });
  };
  const changeDate = (next: string) => {
    setDate(next);
    setTime("");
    onChange?.({ date: next, partySize: party });
  };
  const slotView = bookingSlots(slots, time);
  return (
    <form
      ref={formRef}
      className={["laudro-booking", className].filter(Boolean).join(" ")}
      onSubmit={onSubmit}
      onFocus={warmToken}
      onInput={warmToken}
      noValidate
    >
      <div className="laudro-booking__head">
        <h2 className="laudro-booking__title">{d.booking.title}</h2>
        <p className="laudro-booking__note">{d.booking.note}</p>
      </div>
      <div className="laudro-stepper">
        <label
          className="laudro-booking__label laudro-stepper__label"
          htmlFor={`${idPrefix}-party`}
        >
          {d.form.partySize}
        </label>
        <button
          type="button"
          className="laudro-stepper__btn"
          aria-label={d.booking.fewer}
          disabled={party <= minParty}
          onClick={() => changeParty(party - 1)}
        >
          <svg className="laudro-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M5 12h14" />
          </svg>
        </button>
        <output className="laudro-stepper__value" id={`${idPrefix}-party`} aria-live="polite">
          {party}
        </output>
        <button
          type="button"
          className="laudro-stepper__btn"
          aria-label={d.booking.more}
          disabled={party >= maxParty}
          onClick={() => changeParty(party + 1)}
        >
          <svg className="laudro-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M5 12h14M12 5v14" />
          </svg>
        </button>
        <input type="hidden" name="party_size" value={party} />
      </div>
      <fieldset className="laudro-booking__group">
        <legend>{d.form.date}</legend>
        <div className="laudro-chips">
          {bookingDays(today, dayCount, lang).map((day) => (
            <button
              type="button"
              className="laudro-chip"
              key={day.iso}
              aria-pressed={day.iso === date}
              onClick={() => changeDate(day.iso)}
            >
              <span className="laudro-chip__top">{day.top}</span>
              <span className="laudro-chip__main">{day.main}</span>
            </button>
          ))}
        </div>
        <input type="hidden" name="date" value={date} />
        {errors.date ? <p className="laudro-field__error">{errors.date}</p> : null}
      </fieldset>
      {slotView.slots.length > 0 ? (
        <fieldset className="laudro-booking__group" data-invalid={errors.time ? "true" : undefined}>
          <legend>
            {d.form.time}
            {slotView.anyFull ? (
              <span className="laudro-booking__hint"> {d.booking.fullHint}</span>
            ) : null}
          </legend>
          <div className="laudro-slots">
            {slotView.slots.map((s) => (
              <button
                type="button"
                className="laudro-slot"
                key={s.time}
                disabled={s.disabled}
                aria-pressed={s.pressed}
                onClick={() => setTime(s.time)}
              >
                {s.time}
              </button>
            ))}
          </div>
          <input type="hidden" name="time" value={time} />
          {errors.time ? <p className="laudro-field__error">{errors.time}</p> : null}
        </fieldset>
      ) : (
        <Field name="time" label={d.form.time} error={errors.time} idPrefix={idPrefix}>
          {(p) => <input {...p} type="time" required step={900} />}
        </Field>
      )}
      <div className="laudro-form__row">
        <Field name="name" label={d.form.name} error={errors.name} idPrefix={idPrefix}>
          {(p) => <input {...p} type="text" required autoComplete="name" maxLength={200} />}
        </Field>
        <Field name="phone" label={d.form.phone} error={errors.phone} idPrefix={idPrefix}>
          {(p) => <input {...p} type="tel" required autoComplete="tel" maxLength={40} />}
        </Field>
      </div>
      <Honeypot />
      <FormFooter d={d} status={status} message={message} sendLabel={d.booking.submit} />
    </form>
  );
}
