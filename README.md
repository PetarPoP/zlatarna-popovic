# Zlatarna Popović

Website and admin panel for Zlatarna Popović. Built with
[TanStack Start](https://tanstack.com/start) (React 19, Vite, Tailwind v4),
Prisma 7 on Neon Postgres, and Resend for email. Hosted on Cloudflare Workers.

## Local development

```bash
npm install
cp .dev.vars.example .dev.vars   # fill in the values
npm run dev                      # http://localhost:3000
```

The dev server runs the app inside the Workers runtime (workerd), so local
behaviour matches production. `npm run preview` builds and serves the
production bundle the same way.

Other scripts: `npm run typecheck`, `npm run lint`, `npm run db:push`,
`npm run db:seed`, `npm run cf-typegen`.

## Deploying to Cloudflare Workers

The Worker is configured in `wrangler.jsonc` (name `zlatarna-popovic`).

1. Set the secrets on the Worker (dashboard → Workers → Settings → Variables
   and Secrets, or `npx wrangler secret put <NAME>`):

   | Name | Required | Notes |
   |---|---|---|
   | `DATABASE_URL` | yes | Neon connection string (pooled or direct) |
   | `ADMIN_TOKEN` | yes | Long random string; admin access is disabled when unset |
   | `RESEND_API_KEY` | yes | Email for bookings and inquiries |
   | `TURNSTILE_SECRET_KEY` | no | Only if Turnstile is re-enabled |

   `CONTACT_EMAIL` and `RESEND_FROM_EMAIL` are plain vars in `wrangler.jsonc`.
   Change them there, or override them in the dashboard.

2. Deploy, either:
   - **Git integration (Workers Builds):** connect the repo, build command
     `npm run build`, deploy command `npx wrangler deploy`.
   - **From a machine:** `npm run deploy`.

3. Add a custom domain under the Worker's Settings → Domains & Routes.

The database schema is managed from a developer machine with
`npm run db:push` (it reads `DATABASE_URL` from `.env`).

## Admin

Open `/admin/login` and enter `ADMIN_TOKEN`. The session cookie lasts 30 days.
The old link format `/admin?token=<ADMIN_TOKEN>` still works.
