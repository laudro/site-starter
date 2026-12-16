# Laudro site starter

A styled example restaurant website on the [Laudro](https://laudro.app) API, built with Next.js: menus, lunch, opening hours, booking requests, events and pages, with a simple design you can change. For a plain start with no CSS, use [laudro/site-base](https://github.com/laudro/site-base) or `laudro init`.

## Start

Make a demo restaurant with the `laudro` CLI:

```sh
curl -fsSL https://developers.laudro.app/install.sh | sh
laudro auth login
laudro resto create --demo
```

Click **Use this template** on GitHub. Then make a site for the restaurant and set the guest booking page:

```sh
laudro site create --resto <id>          # prints the site id and the site secret once
laudro site manage-path "/{lang}/booking/{token}" --resto <id>
```

Copy `.env.example` to `.env.local` and fill it in (the comments say where each value comes from). Then:

```sh
pnpm install
pnpm dev   # http://localhost:3200
```

`AGENTS.md` has the rules for a coding agent. Docs: https://developers.laudro.app/docs/get-started

## Instant booking

When the owner turns on instant reservations for a location in the Laudro console, the booking page shows an instant form: the guest picks a time from the free ones, gives name and email (phone and a note are optional) and is booked at once. Nothing to configure here: the page reads `reservations` from the API (`instantFor` in the site kit). A location with request-only, provider or phone mode keeps its form. The page also shows the restaurant phone number for guests who prefer to call, and the confirmation goes to the guest by email.

- A time taken meanwhile shows nearby free times as buttons. A party above the location limit, or instant booking switched off meanwhile, falls back to the booking request form with a message.
- A network failure is retried once with the same idempotency key, so a guest is never booked twice. If the outcome stays unknown, the guest is told to check the email or call.
- Upgrade an existing site: update `@laudrohq/sdk` and `@laudrohq/site-kit`, then copy `src/app/api/reservations/`, `src/components/BookingPanel.tsx`, `src/components/InstantBookingForm.tsx`, the new texts in `src/lib/lang.ts` and the changes to `src/app/[lang]/book/page.tsx` (it renders `BookingPanel`).
- Roll back: the owner switches instant reservations off for the location; the site shows the request form again with no deploy.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](https://github.com/laudro/.github/blob/main/CONTRIBUTING.md). Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` before you open a pull request. A change that sites can use bumps `version` in `package.json` and adds a `CHANGELOG.md` section; the merge then makes a tag.

## License

MIT-0 (MIT No Attribution). Your site may use this code with no notice. See [LICENSE](LICENSE).
