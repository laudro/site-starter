"use client";
import type { BookingLocation, ReservationsConfig } from "@laudrohq/sdk/core";
import { ReservationCreate } from "@laudrohq/sdk/forms";
import { cloneElement, useEffect, useId, useState, type ReactElement } from "react";
import {
  bookingRequestPayload,
  clampParty,
  dictionary,
  initialParty,
  instantFor,
  partyLimits,
  reservationWords,
  type PackFile,
  type SiteLang,
} from "@laudrohq/site-kit";
import { useInstantReservation } from "@laudrohq/site-kit/client";
import { textsFor } from "@/lib/lang";
import type { BookingDayChoice, BookingFormProps, BookingPrefill } from "./BookingForm";
import { Field, FormFooter, Honeypot, int, SentNotice, text } from "./form-core";

export interface InstantBookingFormProps {
  lang: SiteLang;
  messages?: PackFile;
  days: BookingDayChoice[];
  booking: BookingLocation;
  reservations: ReservationsConfig;
  /** Restaurant time zone, to show the nearby times when a time is taken. */
  timezone: string;
  /** The booking request form: shown when instant booking cannot take this booking. */
  requestForm: ReactElement<BookingFormProps>;
  /** Site route for the booking. Default `/api/reservations`. */
  action?: string;
  /** Site route for free times. Default `/api/reservations/availability`. */
  availabilityUrl?: string;
  tokenUrl?: string;
}

/**
 * Instant booking form: free times from the site's route, confirmed at once. One Idempotency-Key
 * per form open (`useInstantReservation`), so a retry never books twice. Falls back to the request
 * form when the party is too large or instant booking is off. The secret stays on the server.
 */
export function InstantBookingForm(props: InstantBookingFormProps) {
  const [round, setRound] = useState(0);
  return <Inner key={round} {...props} onAgain={() => setRound((n) => n + 1)} />;
}

function Inner({
  lang,
  messages,
  days,
  booking,
  reservations,
  timezone,
  requestForm,
  action = "/api/reservations",
  availabilityUrl = "/api/reservations/availability",
  tokenUrl = "/api/form-token",
  onAgain,
}: InstantBookingFormProps & { onAgain: () => void }) {
  const t = textsFor(lang);
  const idPrefix = useId();
  const { min: minParty, max: maxParty } = partyLimits(booking);
  const [date, setDate] = useState("");
  const [party, setParty] = useState(initialParty(minParty, maxParty));
  const [time, setTime] = useState("");
  // What the guest typed in the text fields, kept for the request form on a fallback.
  const [typed, setTyped] = useState<BookingPrefill>({});
  const [answer, setAnswer] = useState<{
    key: string;
    times: string[];
    failed: boolean;
  } | null>(null);

  const partyOk = Number.isInteger(party) && party >= minParty && party <= maxParty;
  const tooLarge = partyOk && !instantFor({ reservations }, party);
  const key = date && partyOk && !tooLarge ? `${date}|${party}` : "";
  useEffect(() => {
    if (!key) return;
    const ctl = new AbortController();
    const q = new URLSearchParams({ date, party_size: String(party) });
    if (booking.location_id) q.set("location_id", booking.location_id);
    fetch(`${availabilityUrl}?${q}`, {
      signal: ctl.signal,
      headers: { accept: "application/json" },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("times");
        return (await res.json()) as { times?: { time: string }[] };
      })
      .then((j) =>
        setAnswer({
          key,
          times: (j.times ?? []).map((x) => x.time),
          failed: false,
        }),
      )
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setAnswer({ key, times: [], failed: true });
      });
    return () => ctl.abort();
    // `date` and `party` are in `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, booking.location_id, availabilityUrl]);

  const loading = !!key && answer?.key !== key;
  const current = key && answer?.key === key ? answer : null;
  // A time picked from the "taken" suggestions stays selectable even if the list lacks it.
  const times = [...(current?.times ?? [])];
  if (time && !times.includes(time)) times.push(time);
  times.sort();

  const {
    d: kitWords,
    errors,
    status,
    message,
    alternatives,
    fallback,
    onSubmit,
    formRef,
    warmToken,
  } = useInstantReservation({
    action,
    tokenUrl,
    lang,
    timezone,
    phone: booking.phone ?? null,
    schema: ReservationCreate,
    build: (fd) =>
      bookingRequestPayload(booking.location_id, {
        date: text(fd, "date"),
        time: text(fd, "time"),
        party_size: int(fd, "party_size"),
        name: text(fd, "name"),
        phone: text(fd, "phone"),
        email: text(fd, "email"),
        note: text(fd, "note"),
      }),
  });
  const d = messages ? dictionary(lang, messages) : kitWords;
  const words = reservationWords(lang, messages);

  if (status === "confirmed") {
    return <SentNotice text={message ?? ""} again={d.form.sendAnother} onAgain={onAgain} />;
  }
  const prefill: BookingPrefill = {
    ...typed,
    ...(date ? { date } : {}),
    ...(time ? { time } : {}),
    ...(Number.isInteger(party) ? { party_size: party } : {}),
  };
  if (tooLarge || fallback) {
    return (
      <>
        <p className="laudro-field__note" role="status">
          {fallback ? message : words.tooLarge}
        </p>
        {cloneElement(requestForm, { initial: prefill })}
      </>
    );
  }
  const phone = booking.phone;
  const timesNote = !date
    ? t.pickDayFirst
    : loading
      ? t.timesLoading
      : current && !current.failed && times.length === 0
        ? t.noTimesLeft
        : null;
  return (
    <form
      ref={formRef}
      className="laudro-form"
      onSubmit={onSubmit}
      onFocus={warmToken}
      onInput={warmToken}
      onChange={(e) => {
        const fd = new FormData(e.currentTarget);
        const v = (n: string) => String(fd.get(n) ?? "");
        setTyped({ name: v("name"), email: v("email"), phone: v("phone"), note: v("note") });
      }}
      noValidate
    >
      <div className="laudro-form__row">
        <Field name="date" label={d.form.date} error={errors.date} idPrefix={idPrefix} d={d}>
          {(p) => (
            <select
              {...p}
              required
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setTime("");
              }}
            >
              <option value="">{t.pickDay}</option>
              {days.map((day) => (
                <option key={day.iso} value={day.iso} disabled={day.closed}>
                  {day.closed ? `${day.label} – ${d.closed}` : day.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field name="time" label={d.form.time} error={errors.time} idPrefix={idPrefix} d={d}>
          {(p) => (
            <>
              <select
                {...p}
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                disabled={loading || times.length === 0}
              >
                <option value="">—</option>
                {times.map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
              {timesNote ? (
                <p className="laudro-field__note" role="status">
                  {timesNote}
                </p>
              ) : null}
            </>
          )}
        </Field>
        <Field
          name="party_size"
          label={d.form.partySize}
          error={errors.party_size}
          idPrefix={idPrefix}
          d={d}
        >
          {(p) => (
            <input
              {...p}
              type="number"
              inputMode="numeric"
              required
              min={minParty}
              max={maxParty}
              value={Number.isNaN(party) ? "" : party}
              onChange={(e) => {
                const n = e.target.valueAsNumber;
                setParty(Number.isNaN(n) ? n : clampParty(n, minParty, maxParty));
              }}
            />
          )}
        </Field>
      </div>
      <Field name="name" label={d.form.name} error={errors.name} idPrefix={idPrefix} d={d}>
        {(p) => <input {...p} type="text" required autoComplete="name" maxLength={200} />}
      </Field>
      <div className="laudro-form__row">
        <Field name="email" label={d.form.email} error={errors.email} idPrefix={idPrefix} d={d}>
          {(p) => <input {...p} type="email" required autoComplete="email" maxLength={254} />}
        </Field>
        <Field name="phone" label={d.form.phone} error={errors.phone} idPrefix={idPrefix} d={d}>
          {(p) => <input {...p} type="tel" autoComplete="tel" maxLength={40} />}
        </Field>
      </div>
      <Field name="note" label={d.form.note} error={errors.note} idPrefix={idPrefix} d={d}>
        {(p) => <textarea {...p} rows={3} maxLength={2000} />}
      </Field>
      <Honeypot />
      {status === "slot_taken" && alternatives.length > 0 ? (
        <div className="laudro-slots">
          {alternatives.map((a) => (
            <button
              type="button"
              className="laudro-slot"
              key={a.start}
              onClick={() => setTime(a.time)}
            >
              {a.label}
            </button>
          ))}
        </div>
      ) : null}
      {status === "retry" ? (
        <p className="laudro-field__note" role="status">
          {t.instantUnknown}
          {phone ? ` ${phone}` : ""}
        </p>
      ) : null}
      {status === "recovering" ? (
        <p className="laudro-field__note" role="status">
          {words.recovering}
        </p>
      ) : null}
      <FormFooter
        d={d}
        status={status === "sending" || status === "recovering" ? "sending" : "idle"}
        message={status === "idle" ? null : message}
        sendLabel={words.submit}
      />
      {phone ? (
        <p className="laudro-field__note">
          {t.instantCall} <a href={`tel:${phone.replace(/\s+/g, "")}`}>{phone}</a>
        </p>
      ) : null}
    </form>
  );
}
