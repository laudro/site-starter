"use client";
import type { BookingLocation } from "@laudrohq/sdk/core";
import { BookingRequestCreate, type RequestCreated } from "@laudrohq/sdk/forms";
import { useEffect, useId, useRef, useState } from "react";
import {
  bookingRequestPayload,
  bookingSummary,
  clampParty,
  initialParty,
  partyLimits,
  dictionary,
  type PackFile,
  type SiteLang,
} from "@laudrohq/site-kit";
import { useLaudroForm } from "@laudrohq/site-kit/client";
import { textsFor } from "@/lib/lang";
import { Field, FormFooter, Honeypot, int, SentNotice, text } from "./form-core";

/** One day to pick: its label and whether the restaurant takes no booking that day. */
export interface BookingDayChoice {
  iso: string;
  label: string;
  closed: boolean;
  /** Why a special day is closed ("Private event"), in the page language. */
  note?: string;
}

interface TimesAnswer {
  key: string;
  times: string[];
  closed: boolean;
  failed: boolean;
}

interface Picked {
  date: string;
  time: string;
  party_size: number;
}

/** What a guest already typed in the instant form, put into the request form on a fallback. */
export interface BookingPrefill {
  date?: string;
  time?: string;
  party_size?: number;
  name?: string;
  email?: string;
  phone?: string;
  note?: string;
}

export interface BookingFormProps {
  lang: SiteLang;
  /** The site's own words for this language (`siteMessages(lang)`): plain JSON, so `src/messages` overrides show. */
  messages?: PackFile;
  /** Days from today, closed ones flagged (`bookingDays`). */
  days: BookingDayChoice[];
  /** Booking settings of the location from `rb.booking()`. */
  booking?: BookingLocation | null;
  /** Site route that calls `rb.bookingRequests.create`. Default `/api/booking`. */
  action?: string;
  /** Site route that returns `{ t }`. Default `/api/form-token`. */
  tokenUrl?: string;
  onSent?: (r: RequestCreated) => void;
  className?: string;
  /** Start with these values (from the instant form). The form's own limits still apply. */
  initial?: BookingPrefill;
}

/** Booking request form. Posts JSON to the site's own route; the secret stays on the server. */
export function BookingForm({
  lang,
  messages,
  days,
  booking,
  action = "/api/booking",
  tokenUrl = "/api/form-token",
  onSent,
  className,
  initial,
}: BookingFormProps) {
  const t = textsFor(lang);
  const idPrefix = useId();
  const { min: minParty, max: maxParty } = partyLimits(booking);
  const [date, setDate] = useState(initial?.date ?? "");
  const [party, setParty] = useState(
    initial?.party_size
      ? clampParty(initial.party_size, minParty, maxParty)
      : initialParty(minParty, maxParty),
  );
  const [answer, setAnswer] = useState<TimesAnswer | null>(null);
  const [time, setTime] = useState(initial?.time ?? "");
  const lastRef = useRef<Picked | null>(null);
  const [sent, setSent] = useState<Picked | null>(null);

  // `?date=` and `?guests=` pre-fill the form (links from the home page). Read once on mount.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const asked = q.get("date");
    const guests = Number(q.get("guests"));
    if (initial) return;
    const later = setTimeout(() => {
      if (asked && days.some((x) => x.iso === asked && !x.closed)) setDate(asked);
      if (Number.isInteger(guests) && guests > 0) setParty(clampParty(guests, minParty, maxParty));
    }, 0);
    return () => clearTimeout(later);
    // `initial` is read once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, minParty, maxParty]);

  const partyOk = Number.isInteger(party) && party >= minParty && party <= maxParty;
  const key = date && partyOk ? `${date}|${party}` : "";
  useEffect(() => {
    if (!key) return;
    const ctl = new AbortController();
    const q = new URLSearchParams({ date, party_size: String(party), lang });
    if (booking?.location_id) q.set("location_id", booking.location_id);
    fetch(`/api/booking-times?${q}`, {
      signal: ctl.signal,
      headers: { accept: "application/json" },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("times");
        return (await res.json()) as { times?: string[]; closed?: boolean };
      })
      .then((j) => {
        const offered = j.times ?? [];
        // Keep the picked time when the new list still has it.
        setTime((prev) => (offered.includes(prev) ? prev : ""));
        setAnswer({ key, times: offered, closed: j.closed === true, failed: false });
      })
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setTime("");
        setAnswer({ key, times: [], closed: false, failed: true });
      });
    return () => ctl.abort();
    // `date` and `party` are in `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, booking?.location_id]);

  const loading = !!key && answer?.key !== key;
  const current = key && answer?.key === key ? answer : null;
  const times = current?.times ?? [];
  const shownTime = times.includes(time) ? time : "";
  const timesNote = !date
    ? t.pickDayFirst
    : loading
      ? t.timesLoading
      : current?.failed
        ? null
        : times.length === 0
          ? current?.closed
            ? t.noTimesClosed
            : t.noTimesLeft
          : null;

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
    onSent: (r) => {
      setSent(lastRef.current);
      onSent?.(r);
    },
    build: (fd) => {
      const payload = {
        date: text(fd, "date"),
        time: text(fd, "time"),
        party_size: int(fd, "party_size"),
        name: text(fd, "name"),
        phone: text(fd, "phone"),
        email: text(fd, "email"),
        note: text(fd, "note"),
      };
      if (payload.date && payload.time && payload.party_size)
        lastRef.current = {
          date: payload.date,
          time: payload.time,
          party_size: payload.party_size,
        };
      return bookingRequestPayload(booking?.location_id, payload);
    },
  });
  const d = messages ? dictionary(lang, messages) : kitWords;
  if (status === "sent") {
    return (
      <SentNotice
        text={booking?.confirm_text ?? d.form.bookingSent}
        {...(sent ? { detail: bookingSummary(sent, lang) } : {})}
        again={d.form.sendAnother}
        onAgain={() => {
          setTime("");
          reset();
        }}
      />
    );
  }
  return (
    <form
      ref={formRef}
      className={["laudro-form", className].filter(Boolean).join(" ")}
      onSubmit={onSubmit}
      onFocus={warmToken}
      onInput={warmToken}
      noValidate
    >
      <div className="laudro-form__row">
        <Field name="date" label={d.form.date} error={errors.date} idPrefix={idPrefix} d={d}>
          {(p) => (
            <select {...p} required value={date} onChange={(e) => setDate(e.target.value)}>
              <option value="">{t.pickDay}</option>
              {days.map((day) => (
                <option key={day.iso} value={day.iso} disabled={day.closed}>
                  {day.closed
                    ? `${day.label} – ${d.closed}${day.note ? ` (${day.note})` : ""}`
                    : day.label}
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
                value={shownTime}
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
              onChange={(e) => setParty(e.target.valueAsNumber)}
            />
          )}
        </Field>
      </div>
      <Field name="name" label={d.form.name} error={errors.name} idPrefix={idPrefix} d={d}>
        {(p) => (
            <input
              {...p}
              type="text"
              required
              autoComplete="name"
              maxLength={200}
              defaultValue={initial?.name ?? ""}
            />
          )}
      </Field>
      <div className="laudro-form__row">
        <Field name="phone" label={d.form.phone} error={errors.phone} idPrefix={idPrefix} d={d}>
          {(p) => (
            <input
              {...p}
              type="tel"
              autoComplete="tel"
              maxLength={40}
              defaultValue={initial?.phone ?? ""}
            />
          )}
        </Field>
        <Field name="email" label={d.form.email} error={errors.email} idPrefix={idPrefix} d={d}>
          {(p) => (
            <input
              {...p}
              type="email"
              autoComplete="email"
              maxLength={254}
              defaultValue={initial?.email ?? ""}
            />
          )}
        </Field>
      </div>
      <p className="laudro-field__note">{t.bookContactHint}</p>
      <Field name="note" label={d.form.note} error={errors.note} idPrefix={idPrefix} d={d}>
        {(p) => <textarea {...p} rows={3} maxLength={2000} defaultValue={initial?.note ?? ""} />}
      </Field>
      <Honeypot />
      <FormFooter d={d} status={status} message={message} sendLabel={d.form.sendBooking} />
    </form>
  );
}
