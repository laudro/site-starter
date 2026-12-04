"use client";
import { ContactCreate, type RequestCreated } from "@laudrohq/sdk/forms";
import { useId } from "react";
import { contactPayload, dictionary, type PackFile, type SiteLang } from "@laudrohq/site-kit";
import { useLaudroForm } from "@laudrohq/site-kit/client";
import { Field, FormFooter, Honeypot, SentNotice, text } from "./form-core";

export interface ContactFormProps {
  lang: SiteLang;
  /** The site's own words for this language (`siteMessages(lang)`): plain JSON, so `src/messages` overrides show. */
  messages?: PackFile;
  action?: string;
  tokenUrl?: string;
  phone?: string | null;
  onSent?: (r: RequestCreated) => void;
  className?: string;
}

/** Contact form: name, email, optional phone, message. */
export function ContactForm({
  lang,
  messages,
  action = "/api/contact",
  tokenUrl = "/api/form-token",
  phone,
  onSent,
  className,
}: ContactFormProps) {
  const idPrefix = useId();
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
    schema: ContactCreate,
    phone: phone ?? null,
    ...(onSent ? { onSent } : {}),
    build: (fd) =>
      contactPayload({
        name: text(fd, "name"),
        email: text(fd, "email"),
        phone: text(fd, "phone"),
        message: text(fd, "message"),
      }),
  });
  const d = messages ? dictionary(lang, messages) : kitWords;
  if (status === "sent")
    return (
      <SentNotice text={d.form.contactSent} again={d.form.sendAnotherMessage} onAgain={reset} />
    );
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
        <Field name="name" label={d.form.name} error={errors.name} idPrefix={idPrefix} d={d}>
          {(p) => <input {...p} type="text" required autoComplete="name" maxLength={200} />}
        </Field>
        <Field name="email" label={d.form.email} error={errors.email} idPrefix={idPrefix} d={d}>
          {(p) => <input {...p} type="email" required autoComplete="email" maxLength={254} />}
        </Field>
        <Field name="phone" label={d.form.phone} error={errors.phone} idPrefix={idPrefix} d={d}>
          {(p) => <input {...p} type="tel" autoComplete="tel" maxLength={40} />}
        </Field>
      </div>
      <Field name="message" label={d.form.message} error={errors.message} idPrefix={idPrefix} d={d}>
        {(p) => <textarea {...p} rows={5} required maxLength={5000} />}
      </Field>
      <Honeypot />
      <FormFooter d={d} status={status} message={message} sendLabel={d.form.sendMessage} />
    </form>
  );
}
