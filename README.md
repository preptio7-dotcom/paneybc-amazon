# Preptio

Next.js 16 (App Router) application with Prisma + Neon Postgres, Cloudflare R2
object storage, and optional Upstash Redis for shared rate limiting.

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm start
```

## Deployment

This repository is prepared for **AWS Amplify Hosting** (Next.js SSR compute).

- `amplify.jsonc` configures the Amplify Gen 3 build (Next.js adapter,
  `.amplify` output).
- `docs/amplify-deployment.md` covers environment variables, cron jobs, and
  differences from Vercel.
- The `crons` in `vercel.json` do not run on Amplify; see the deployment doc.
