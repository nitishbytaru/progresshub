# progresshub

Track your X impressions toward 500K, and your training, weight and food. One account, two products, on the web and Android.

| | Address | Code | Design |
|---|---|---|---|
| Chooser | [progresshub.space](https://progresshub.space) | `src/app/(hub)` | |
| X impressions | [x.progresshub.space](https://x.progresshub.space) | `src/app/(main)` | `DESIGN.md` |
| Fit | [fit.progresshub.space](https://fit.progresshub.space) | `src/app/(fit)` | `FIT-DESIGN.md` |
| Android app (not on Google Play yet) | | `mobile/` | Both, never mixed |

Built with Next.js 16, React 19, Tailwind v4, shadcn/ui and Supabase, hosted on Vercel. `src/proxy.ts` sends each address to its product and checks sign-in.

## What changed last (December 2026)

**X impressions**
- The landing page is at the main address for everyone. Signed in, it shows "My race" and no log in or sign up; the app itself opens on `/analytics`. `/welcome` redirects to `/`.
- Race Day redesign of the landing page, analytics, leaderboard, profile, public creator pages, tutorial and the progress share card.
- Daily progress is a window opened from a button on every page, not a page of its own.

**Fit**
- Pure black background, a redesigned Me page, and logging in a window opened from a button on every page.
- Logging is four steps with Dumbo: Gym, Weight (a moving scale), Muscles, Sets. Last time's numbers are filled in, a past workout can be repeated, and the bars along the top show what has been entered.
- Abs and Arms added, with new exercises. The weight trend card is gone from Home.

**Both**
- The logo switches between the two products, with an animated crossing.

## To do

**Play Store release, in this order** (details in [`mobile/RELEASE.md`](mobile/RELEASE.md))

- [ ] Put the new start page live: merge `android-app` into `main`. It is finished and builds, but progresshub.space still shows the old one.
- [ ] Back up the upload key off this laptop: `~/progresshub-upload-key.jks` and `mobile/android/keystore.properties`. Never commit either.
- [ ] Set up the support@progresshub.space mailbox, or pick another address. It can't receive mail now, and the live privacy page shows it.
- [ ] Check the app on a phone with TalkBack on, and offline.
- [ ] Play Console: create the app and upload `mobile/android/app/build/outputs/bundle/release/app-release.aab` to Internal testing.
- [ ] Copy the SHA-1 from Play Console → App signing and add a second Android client in Google Cloud. Google sign-in fails in the Play version until then.
- [ ] Test Google sign-in in the version installed from Play.
- [ ] Make a Google test account with sample logs for Play's reviewers.
- [ ] Fill in the store listing and App content forms. Text and pictures are in `mobile/store/`, form answers in `mobile/RELEASE.md`.
- [ ] If the Play account is personal and newer than November 13, 2023: 12 testers for 14 days, then apply for production.

**Website and app**

- [ ] Check the live site after the December 2026 release: sign in, sign out, the Back button after signing in, logging a workout, and the menus on a phone. The full test run was skipped for that release; Safari, Firefox and real phones were not tested.
- [ ] Fit logging: "Say it or paste it". Paste or speak a workout, AI fills in the sets, and the user reviews them before saving.
- [ ] Fix the React hydration warning (#418) on Fit pages when reduced motion is on.

Ideas, not decided: the other five X share cards in the Race Day look, a Fit landing page for signed-in visitors, saving the 500K deadline to the account instead of the browser, and brighter outlines in Fit.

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
