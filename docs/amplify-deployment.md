# Deploying Preptio on AWS Amplify (Gen 3)

This repository is prepared for **AWS Amplify (Gen 3)** hosting, as an
alternative to Vercel. The Amplify app is `paneybc-amazon`.

## Requirements

- `next` **16.2 or newer**. Amplify supports Next.js 15.5.15+, but `proxy.ts`
  (Node.js middleware) requires Amplify's Next.js 16.2+ adapter. On 16.0/16.1,
  middleware must use the edge runtime.
- Node.js **24** for the build (`.nvmrc` / `.node-version` are already `24`).
- An AWS Amplify app connected to
  `https://github.com/preptio7-dotcom/paneybc-amazon.git`.

## Build settings

Amplify Gen 3 reads `amplify.jsonc` from the repository root:

```jsonc
{
  "name": "paneybc-amazon",
  "deploy": {
    "install": "npm ci",
    "build": "npx @aws-amplifygen3/adapter-nextjs",
    "output_directory": ".amplify"
  }
}
```

The Next.js adapter **is** the build command. Don't use `npm run build` as the
Amplify build command: the adapter runs the Next.js build itself and writes the
hosting manifest to `.amplify`. Deploying the plain `.next` output produces a
"successful" deployment where every URL returns `404 Not Found`.

If you use the console's **Edit build configuration** form, enter the same
values: install `npm ci`, build `npx @aws-amplifygen3/adapter-nextjs`, output
directory `.amplify`.

### EMFILE during the build

`next.config.mjs` imports `scripts/limit-fs-concurrency.cjs`, which caps
concurrent `fs.promises` reads during Next's build trace (default 128; tune
with `PREPTIO_FS_CONCURRENCY`). `npm run build` loads it too. This avoids
`EMFILE: too many open files` on build containers with low file-descriptor
limits.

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

The repo includes `.github/workflows/streak-reconciliation.yml` and
`.github/workflows/email-campaigns.yml` for these two jobs. Add the repository
secrets `PREPTIO_BASE_URL` and `PUBLISH_CRON_SECRET` (the same value as the
server's `CRON_SECRET`). Scheduled GitHub Actions run only from the default
branch, and can be delayed or disabled after 60 days of repository inactivity.

## Differences from Vercel

- All routes run in **one** compute function (2 GB memory, 60 s timeout,
  512 MB package limit), not per-route functions.
- Edge runtime for routes is not supported; this app uses Node.js runtime
  routes, which are supported.
- Amplify's ISR/edge cache behaves differently from Vercel's.
- AWS Lambda blocks outbound SMTP on port 25. Use port 587/465 for `nodemailer`.

## Deploy

1. Commit `amplify.jsonc` and push it to the `paneybc-amazon` repository.
2. Merge to `main` (the `production` environment tracks `main`).
3. Add the environment variables above.
4. Redeploy, then open `https://paneybc-amazon.amplify.app/` and confirm it
   returns the app instead of `404 Not Found`.
5. Attach the custom domain and update `COOKIE_DOMAIN` /
   `NEXT_PUBLIC_APP_URL` if needed.
