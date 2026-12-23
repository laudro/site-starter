# Changelog

## 0.3.0

- Use `@laudrohq/sdk` ^0.12.0 and `@laudrohq/site-kit` ^0.14.0. A form that a guest opened before the site went live (which changes the site secret) now still arrives. If a form is too old, the site sends it once more with a new form token. If that fails too, it asks the guest to reload the page.
- New test `test/laudro-packages.test.ts`: fails when an older sdk or site-kit is installed.
- To upgrade a site made from an earlier version: raise the two packages. No code of the site changes.

## 0.2.0

- Instant booking: the booking page shows an instant form when the location advertises instant reservations (`BookingPanel`, `InstantBookingForm`, routes `/api/reservations` and `/api/reservations/availability`). Request-only, provider and phone modes are unchanged. `llms.txt` mentions it.
- Use `@laudrohq/sdk` 0.11 and `@laudrohq/site-kit` 0.13.

## 0.1.1

- Use `@laudrohq/sdk` 0.10.3 and `@laudrohq/site-kit` 0.12.3, the first releases from their own repos.

## 0.1.0

- First release from this repo.
