import type { BookingLocation, ReservationsConfig } from "@laudrohq/sdk/core";
import { instantFor, type PackFile, type SiteLang } from "@laudrohq/site-kit";
import { BookingForm, type BookingDayChoice } from "./BookingForm";
import { InstantBookingForm } from "./InstantBookingForm";

export interface BookingPanelProps {
  lang: SiteLang;
  messages?: PackFile;
  days: BookingDayChoice[];
  booking: BookingLocation;
  /** `site.reservations`: used when the location says nothing itself. */
  siteReservations?: ReservationsConfig | undefined;
  /** Restaurant time zone (`site.timezone`), for the times offered when a time is taken. */
  timezone: string;
}

/**
 * The booking form of the chosen location: the instant form when the location (or else the site)
 * advertises instant reservations and takes requests; otherwise the request form, unchanged.
 * Provider and phone modes never get the instant form.
 */
export function BookingPanel({
  lang,
  messages,
  days,
  booking,
  siteReservations,
  timezone,
}: BookingPanelProps) {
  const request = (
    <BookingForm lang={lang} days={days} booking={booking} {...(messages ? { messages } : {})} />
  );
  const reservations = booking.reservations ?? siteReservations;
  const takesRequests = booking.mode === "request" || booking.mode === "both";
  if (!takesRequests || !instantFor({ reservations })) return request;
  return (
    <InstantBookingForm
      lang={lang}
      days={days}
      booking={booking}
      reservations={reservations as ReservationsConfig}
      timezone={timezone}
      requestForm={request}
      {...(messages ? { messages } : {})}
    />
  );
}
