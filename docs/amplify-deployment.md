# Deploying Preptio on AWS Amplify Hosting

This branch is prepared for AWS Amplify Hosting (Next.js SSR compute), as an
alternative to Vercel.

## Requirements

- `next` **16.2 or newer**. Amplify supports Next.js 15.5.15+, but `proxy.ts`
  (Node.js middleware) requires Amplify's Next.js 16.2+ adapter. On 16.0/16.1,
  middleware must use the edge runtime.
- Node.js **24** for the build (`.nvmrc` / `.node-version` are already `24`).
- An AWS Amplify app connected to
  `https://github.com/preptio7-dotcom/paneybc-amazon.git`.

## Build settings

`amplify.yml` in the repo root is used automatically:

- `ulimit -n 65536` (Next's build trace can hit `EMFILE` otherwise)
- `npm ci`
- `npm run build` (`next build --webpack`)
- artifacts from `.next`

If Amplify asks for build settings in the console, keep the same commands.
Make sure the app is set to use the repository's `amplify.yml`; if the log
shows `npm install` instead of `npm ci`, the console build spec is overriding
the repository file.

If the build fails with `EMFILE: too many open files`, the file-descriptor
limit was not raised. Add `ulimit -n 65536` to both the `preBuild` and `build`
phases (as in `amplify.yml`). As a second layer of defence, `npm run build`
loads `scripts/limit-fs-concurrency.cjs`, which caps concurrent file reads
during Next's build trace (default 128; tune with `PREPTIO_FS_CONCURRENCY`).

## Environment variables

Set these in **Amplify → App settings → Environment variables**. Never commit
`.env`.

Required for the app:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon Postgres connection string |
| `JWT_SECRET` | Auth token signing |
| `COOKIE_DOMAIN` | Cookie scope for the production domain |
| `NEXT_PUBLIC_APP_URL` | Public site URL (links, emails, redirects) |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_BASE_URL` | Cloudflare R2 uploads |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Email (or the `BREVO_SMTP_*` equivalents) |
| `CRON_SECRET` | Protects `/api/cron/*` endpoints |
| `PAYWALL_ENFORCED`, `LAUNCH_AT` | Paywall behaviour. Set `PAYWALL_ENFORCED=true` to keep the paywall on (or use the admin beta toggle). Copy the existing production `LAUNCH_AT` value exactly — it must never change. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Web push |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Optional shared rate limiting |

Do **not** copy `VERCEL_OIDC_TOKEN` or Vercel-specific variables to Amplify.

## Cron jobs

Amplify Hosting does not run the `crons` in `vercel.json`. Move these two jobs
to EventBridge Scheduler, a small Lambda, or GitHub Actions:

| Endpoint | Former Vercel schedule |
| --- | --- |
| `/api/cron/streak-reconciliation` | `5 0 * * *` |
| `/api/cron/email-campaigns` | `0 15 * * *` |

The existing GitHub Actions pattern in this repo (`curl` with
`Authorization: Bearer $CRON_SECRET`) can be reused: add the two endpoints as
workflows with `PREPTIO_BASE_URL` and `PUBLISH_CRON_SECRET` repository secrets.

## Differences from Vercel

- All routes run in **one** compute function (2 GB memory, 60 s timeout,
  512 MB package limit), not per-route functions.
- Edge runtime for routes is not supported; this app uses Node.js runtime
  routes, which are supported.
- Amplify's ISR/edge cache behaves differently from Vercel's.
- AWS Lambda blocks outbound SMTP on port 25. Use port 587/465 for `nodemailer`.

## Deploy

1. Push this branch to the `paneybc-amazon` repository.
2. In Amplify, connect the repository and branch.
3. Add the environment variables above.
4. Deploy, then attach the custom domain and update `COOKIE_DOMAIN` /
   `NEXT_PUBLIC_APP_URL` if needed.
