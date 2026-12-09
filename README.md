# LadhaQuest

Authentic African & world recipes with smart pantry matching.

**Live site:** [https://www.ladhaquest.com](https://www.ladhaquest.com)

## Stack

- Vite + React + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase

## Local development

```sh
npm i
cp .env.example .env.local
npm run dev
```

Build for production:

```sh
npm run build
```

### Environment notes

- `VITE_BRAND_SAME_AS` — optional comma-separated https profile URLs for Organization `sameAs` once social handles are claimed. Until set, schema falls back to `/about` and `/press`.
- Analytics IDs are consent-gated; see `.env.example` for overrides.

## Deploy

This app is deployed via Coolify from `origin/main`. Push to `main` to trigger a redeploy.
