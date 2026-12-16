import { bookingDayCount, bookingDays, instantFor } from "@laudrohq/site-kit";
import type { Metadata } from "next";
import { BookingPanel } from "@/components/BookingPanel";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { TrackedLink } from "@/components/track";
import { getBooking, getBookingHours, getSite, getToday } from "@/lib/data";
import { type LangParams, textsFor } from "@/lib/lang";
import { langOf, siteMessages } from "@/lib/site-langs";
import { pageMeta } from "@/lib/meta";
import { hrefs } from "@/lib/routes";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const lang = await langOf(params);
  const site = await getSite(lang);
  return pageMeta(lang, hrefs("book", site), {
    siteName: site.name,
    site,
    title: textsFor(lang).bookTitle,
  });
}

export default async function BookPage({ params }: LangParams) {
  const lang = await langOf(params);
  const t = textsFor(lang);
  const [site, booking, today] = await Promise.all([getSite(lang), getBooking(lang), getToday()]);
  const main = booking.locations[0] ?? null;
  const dayCount = bookingDayCount(60, main?.max_days_ahead);
  const hoursDays = main ? await getBookingHours(lang, dayCount) : [];
  // The page is ISR: `today` and the day list can be up to `revalidate` seconds old. The BookingForm
  // asks /api/booking-times, and the API refuses a past or closed day.
  const days = bookingDays(today, dayCount, lang, hoursDays).map((x) => ({
    iso: x.iso,
    label: `${x.top} ${x.main}`,
    closed: x.closed === true,
    ...(x.note ? { note: x.note } : {}),
  }));
  const phone = main?.phone ?? site.contact.phone;
  const takesRequests = main?.mode === "request" || main?.mode === "both";
  // Instant booking: the location (or else the site) advertises it. Staff turn it on in the console.
  const instant =
    takesRequests && instantFor({ reservations: main?.reservations ?? site.reservations });
  const providerUrl = main?.mode === "provider" || main?.mode === "both" ? main.provider_url : null;

  return (
    <>
      <SiteHeader site={site} lang={lang} alt={hrefs("book", site)} />
      <main>
        <h1>{t.bookTitle}</h1>
        {!main ? <p>{t.bookNone}</p> : null}
        {main?.mode === "phone_only" && phone ? (
          <p>
            {t.bookPhoneOnly}{" "}
            <TrackedLink href={`tel:${phone.replace(/\s+/g, "")}`} track="call_tap" lang={lang}>
              {phone}
            </TrackedLink>
          </p>
        ) : null}
        {providerUrl ? (
          <p>
            <TrackedLink
              className="laudro-button"
              href={providerUrl}
              rel="noopener"
              track="booking_provider_tap"
              trackUrl={providerUrl}
              lang={lang}
            >
              {t.bookProvider}
            </TrackedLink>
          </p>
        ) : null}
        {takesRequests ? (
          <>
            <p>{instant ? t.bookInstantIntro : t.bookIntro}</p>
            <BookingPanel
              lang={lang}
              messages={siteMessages(lang)}
              days={days}
              booking={main}
              siteReservations={site.reservations}
              timezone={site.timezone}
            />
          </>
        ) : null}
      </main>
      <SiteFooter site={site} />
    </>
  );
}
