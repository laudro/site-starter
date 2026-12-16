# AGENTS.md

This is a restaurant website built on the Laudro API. It is a Next.js App Router site. Staff edit all restaurant data in the Laudro console. This site only reads that data and sends guest forms (booking requests, event requests, contact).

Before you change code here, read the Laudro skill: the npm package `@laudrohq/skill` (`SKILL.md` and `references/`). Copy it to your agent's skills folder (for Claude Code: `.claude/skills/laudro/`). It has the rules that this file only lists.

## Set up

1. Copy `.env.example` to `.env.local`. Fill in `LAUDRO_API_URL`, `LAUDRO_SITE_SECRET`, `LAUDRO_WEBHOOK_SECRET`, `LAUDRO_SITE_ID` and `SITE_URL`.
2. No restaurant yet? Make a demo one with the `laudro` CLI: `laudro auth login`, then `laudro resto create --demo`. Then `laudro site create --resto <id>` prints the site id and secret once (or in the developer site: Sites, Create site), and `laudro site manage-path "/{lang}/booking/{token}" --resto <id>` sends guests to this site's booking page. `.env.example` says where each value goes.
3. Start the site: `pnpm dev` (port 3200).

## Where things are

- `src/app/[lang]/`: pages. `et` is the default language, `en` is the second.
- `src/app/api/`: the site's own server routes. The browser posts forms here. These routes call Laudro with the secret.
  - `booking`, `event-request`, `contact`: form handlers (`createFormHandler` from the site kit).
  - `reservations`, `reservations/availability`: instant booking (`createReservationHandler`, `createReservationAvailabilityHandler`). The browser sends an `Idempotency-Key`.
  - `form-token`: signs the anti-spam form token.
  - `revalidate`, `laudro-webhook`: content webhooks. They verify the signature, then clear the cache.
  - `laudro-preview`: draft preview mode.
- `src/lib/laudro.ts`: the one Laudro client (`@laudrohq/sdk/next`). Server only.
- `src/lib/data.ts`: cached reads for pages.
- `src/lib/paused.ts`: a paused restaurant sends the visitor to `/closed`.
- `src/lib/env.ts`: env variables, checked at start.

## Rules

- The site secret stays on the server. Never import `src/lib/laudro.ts` into a client component. Never add a `NEXT_PUBLIC_` variable with a secret.
- The browser never calls the Laudro API. It calls `src/app/api/*`.
- A booking request is a request, not a confirmed reservation. The text must say so. Only the instant form (`InstantBookingForm`) may say "booked", and only after the API answered `confirmed`.
- Instant booking: `BookingPanel` shows the instant form when `instantFor(location)` (or else the site) is true and the location takes requests. Otherwise the request form shows, unchanged. Never decide this in the browser from a guess. On `too_large` or `unavailable` the form shows the request form. Keep one idempotency key per form open; never resubmit with a new key after an unknown outcome.
- Show only the allergens the API sends.
- Read every restaurant text, price and opening hour from the API. Do not hard-code them.
- Use the location `timezone` for hours and "open now".
- Do not change the webhook signature checks.
- Use `@laudrohq/sdk/next` in this Next.js site. Use `@laudrohq/sdk/core` only in code that does not run in Next.

## Check your work

- `pnpm typecheck`
- `pnpm test`: unit tests (vitest).
- `pnpm lint`
- `pnpm build`

All of them must pass before the work is done.
