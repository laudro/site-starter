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

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](https://github.com/laudro/.github/blob/main/CONTRIBUTING.md). Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` before you open a pull request. A change that sites can use bumps `version` in `package.json` and adds a `CHANGELOG.md` section; the merge then makes a tag.

## License

MIT-0 (MIT No Attribution). Your site may use this code with no notice. See [LICENSE](LICENSE).
