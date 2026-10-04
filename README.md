# Zlatarna Popović

Website and admin panel for Zlatarna Popović. Built with
[TanStack Start](https://tanstack.com/start) (React 19, Vite, Tailwind v4),
Prisma 7 on Cloudflare D1, and (optionally) Resend for email. Hosted on
Cloudflare Workers.

## Local development

```bash
npm install
cp .dev.vars.example .dev.vars   # optional: RESEND_API_KEY etc.
npm run db:migrate:local         # create the tables in the local D1
npm run db:seed:local            # optional: sample gallery items
npm run dev                      # http://localhost:3000
```

The dev server runs the app inside the Workers runtime (workerd), so local
behaviour matches production. `npm run preview` builds and serves the
production bundle the same way.

Other scripts: `npm run typecheck`, `npm run lint`, `npm run cf-typegen`.

## Deploying to Cloudflare Workers

The Worker and its D1 database are configured in `wrangler.jsonc`.

```bash
npx wrangler login
npm run deploy            # build, deploy, apply D1 migrations
npm run db:seed:remote    # optional, once: sample gallery items
```

The D1 database `zlatarna-popovic` already exists (its id is in
`wrangler.jsonc`), with the tables and sample gallery in place.
`npm run deploy` prints the live `*.workers.dev` URL.

Alternatively, connect the repo once in the Cloudflare dashboard (Workers &
Pages → Create → Import a repository, build command `npm run build`, deploy
command `npx wrangler deploy`) and every push to `master` deploys itself. New
migrations then still need `npm run db:migrate:remote`. Add a custom domain
under the Worker's Settings → Domains & Routes.

Settings:

| Name | Where | Notes |
|---|---|---|
| `ADMIN_TOKEN` | `vars` in `wrangler.jsonc` | Currently the test value `test12345`; replace it with a long random secret (`wrangler secret put ADMIN_TOKEN`, and remove it from `vars`) before going live |
| `RESEND_API_KEY` | secret | Optional. Without it no emails are sent; bookings and inquiries are still saved |
| `TURNSTILE_SECRET_KEY` | secret | Optional, only if Turnstile is re-enabled |
| `CONTACT_EMAIL`, `RESEND_FROM_EMAIL` | `vars` in `wrangler.jsonc` | |

## Database changes

Edit `prisma/schema.prisma`, then write the SQL for the change as a new file
in `migrations/` (`npx wrangler d1 migrations create DB <name>`), and apply it
with `npm run db:migrate:local` / `npm run db:migrate:remote`.

## Admin

Open `/admin/login` and enter `ADMIN_TOKEN` (`test12345` for now). The session cookie lasts 30 days.
The old link format `/admin?token=<ADMIN_TOKEN>` still works.
