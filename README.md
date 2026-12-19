# progresshub

Track your X impressions toward 500K, and your training, weight and food. One account, two products, on the web and Android.

| | Address | Code | Design |
|---|---|---|---|
| Chooser | [progresshub.space](https://progresshub.space) | `src/app/(hub)` | |
| X impressions | [x.progresshub.space](https://x.progresshub.space) | `src/app/(main)` | `DESIGN.md` |
| Fit | [fit.progresshub.space](https://fit.progresshub.space) | `src/app/(fit)` | `FIT-DESIGN.md` |
| Android app (not on Google Play yet) | | `mobile/` | Both, never mixed |

Built with Next.js 16, React 19, Tailwind v4, shadcn/ui and Supabase, hosted on Vercel. `src/proxy.ts` sends each address to its product and checks sign-in.

## Run the website

Put your Supabase project's values in `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Then:

```bash
npm install
npm run dev
```

Open http://localhost:3000 for X impressions, http://fit.localhost:3000 for fit and http://progresshub.localhost:3000 for the chooser.

Check a change with `npm run lint && npx tsc --noEmit && npm run build`.

## Optional settings

Never commit these values.

| Feature | Variables |
|---|---|
| Site addresses and shared login | `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_FIT_URL`, `NEXT_PUBLIC_COOKIE_DOMAIN` |
| Fit coach | `GROQ_API_KEY` |
| Bots and reminders | `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` |
| X Telegram bot | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` |
| Fit Telegram bot | `TELEGRAM_FIT_BOT_TOKEN`, `TELEGRAM_FIT_WEBHOOK_SECRET`, `NEXT_PUBLIC_TELEGRAM_FIT_BOT_USERNAME` |
| WhatsApp bot | `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_REMINDER_TEMPLATE`, `WHATSAPP_REMINDER_TEMPLATE_LANG` |
| Google Analytics | `NEXT_PUBLIC_GA_MEASUREMENT_ID` |

To run a bot locally, set `TELEGRAM_DEV_BOT_TOKEN` or `TELEGRAM_FIT_DEV_BOT_TOKEN` and use `npm run bot:dev` or `npm run fitbot:dev`.

## Database and deploys

- `supabase/migrations/` holds the schema. Row Level Security decides who can read and write each row.
- Pushing to `main` deploys the live website. Migrations are applied separately.
- `vercel.json` schedules the daily reminders.

## Android

- [`mobile/README.md`](mobile/README.md): run the app
- [`README.android.md`](README.android.md): what the app covers and why
- [`mobile/RELEASE.md`](mobile/RELEASE.md): what is left before Google Play
