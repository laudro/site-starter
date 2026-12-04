import type { ReactNode } from "react";
import { mailtoHref, telHref } from "@laudrohq/site-kit";

export interface ContactBlockProps {
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  className?: string;
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className="laudro-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** Address, phone and e-mail with icons. Phone and e-mail are links. Server component. */
export function ContactBlock({ address, phone, email, className }: ContactBlockProps) {
  if (!address && !phone && !email) return null;
  return (
    <ul className={["laudro-contact", className].filter(Boolean).join(" ")}>
      {address ? (
        <li className="laudro-contact__item">
          <Icon>
            <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
          </Icon>
          <span>{address}</span>
        </li>
      ) : null}
      {phone ? (
        <li className="laudro-contact__item">
          <Icon>
            <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
          </Icon>
          <a href={telHref(phone)}>{phone}</a>
        </li>
      ) : null}
      {email ? (
        <li className="laudro-contact__item">
          <Icon>
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="m22 7-10 6L2 7" />
          </Icon>
          <a href={mailtoHref(email)}>{email}</a>
        </li>
      ) : null}
    </ul>
  );
}
