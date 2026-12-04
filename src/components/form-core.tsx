"use client";
import { cleanInt, cleanText, type Dictionary } from "@laudrohq/site-kit";
import type { FormStatus } from "@laudrohq/site-kit/client";
import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

function isControl(el: EventTarget): el is Control {
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  );
}

/** Text for a filled field the browser finds invalid. Empty fields wait for submit. */
function blurMessage(el: Control, d: Dictionary): string | undefined {
  if (el.validity.valid || el.validity.valueMissing) return undefined;
  if (el.type === "email" && el.validity.typeMismatch) return d.form.invalidEmail;
  return d.form.invalid;
}

/** Optional text; empty becomes undefined so optional schema fields pass. */
export function text(fd: FormData, key: string): string | undefined {
  return cleanText(fd.get(key));
}

/** Integer or undefined. */
export function int(fd: FormData, key: string): number | undefined {
  return cleanInt(fd.get(key));
}

export interface FieldProps {
  name: string;
  label: string;
  error?: string | undefined;
  children: (props: {
    id: string;
    name: string;
    "aria-invalid"?: true;
    "aria-describedby"?: string;
  }) => ReactNode;
  idPrefix: string;
  /** With the dictionary, a filled field is checked when focus leaves it. */
  d?: Dictionary;
}

/** Label, control and error message, wired with ids for screen readers. */
export function Field({ name, label, error, children, idPrefix, d }: FieldProps) {
  const [blurError, setBlurError] = useState<string | undefined>();
  const shown = error ?? blurError;
  const id = `${idPrefix}-${name}`;
  const errId = `${id}-error`;
  const check = (e: FocusEvent<HTMLDivElement>) => {
    if (d && isControl(e.target)) setBlurError(blurMessage(e.target, d));
  };
  return (
    <div
      className="laudro-field"
      data-invalid={shown ? "true" : undefined}
      onBlur={check}
      onChange={(e) => {
        // Clear the note as soon as the value is fixed; do not add one while typing.
        if (blurError && d && isControl(e.target) && !blurMessage(e.target, d))
          setBlurError(undefined);
      }}
    >
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        name,
        ...(shown ? { "aria-invalid": true, "aria-describedby": errId } : {}),
      })}
      {shown ? (
        <p className="laudro-field__error" id={errId}>
          {shown}
        </p>
      ) : null}
    </div>
  );
}

/** Off-screen field that people never see; bots fill it. Sent as `hp`. */
export function Honeypot() {
  return (
    <div className="laudro-hp" aria-hidden="true">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );
}

export function FormFooter({
  d,
  status,
  message,
  sendLabel,
}: {
  d: Dictionary;
  status: FormStatus;
  message: string | null;
  sendLabel?: string | undefined;
}) {
  return (
    <div className="laudro-form__footer">
      {message ? (
        <p className="laudro-form__message" role="alert">
          {message}
        </p>
      ) : null}
      <button
        className="laudro-button"
        type="submit"
        disabled={status === "sending"}
        aria-busy={status === "sending"}
      >
        {status === "sending" ? d.form.sending : (sendLabel ?? d.form.send)}
      </button>
    </div>
  );
}

export function SentNotice({
  text: msg,
  again,
  onAgain,
  detail,
}: {
  detail?: string;
  text: string;
  again: string;
  onAgain: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Move focus to the notice so keyboard and screen reader users land on the result.
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div className="laudro-form laudro-form--sent" role="status" ref={ref} tabIndex={-1}>
      <p className="laudro-form__sent">{msg}</p>
      {detail ? <p className="laudro-form__summary">{detail}</p> : null}
      <button type="button" className="laudro-button laudro-button--secondary" onClick={onAgain}>
        {again}
      </button>
    </div>
  );
}
