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
- Logging is four steps: Gym, Weight (a moving scale), Muscles, Sets. Last time's numbers are filled in, a past workout can be repeated, and the bars along the top show what has been entered.
- Abs and Arms added, with new exercises. The weight trend card is gone from Home.

**Both**
- The logo switches between the two products, with an animated crossing.

**Website and app (December 24)**
- Dumbo is gone from the website too: Home says what to train next instead, and the AI is Coach everywhere.
- The website has the app's gym streak chain, gym days calendar and plain labels.
- "Say it or paste it": a typed, pasted or spoken workout becomes sets to check before saving.
- An exercise is a shade of its muscle's colour, an average day or better is green, and the log button shrinks to a tick once today is logged.

**Android app (December 25)**
- The app opens on the half used last, X or Fit, until you switch.
- Fit Home, Weight, Gym streak, Muscles, Food and Me redrawn: one drawing per card, few words, no flat bars.
- Logging is a screen with a back arrow: one row on top (back, day, weigh-in), two bodies to tap for the muscles, then one big exercise at a time. Everything else is behind More.
- Exercise photos are sharp (850px) and move between start and end. They add about 20 MB to the app.
- The top bar scrolls away with the page.

**Android app (December 23)**
- Every screen shows one main fact per card; the details open in a window behind a tap.
- Workouts are logged live, set by set. Each set is a bumper plate you turn to set the reps, a short set can be finished lighter, and planks have a timer. Sets are kept on the phone without signal and sent later.
- Gym days are a calendar of plates.
- The week plan fits itself around swapped or skipped sessions.
- Nine labels a first-time tester misread are now in plain words.
- Dumbo is gone from the app; the AI is called Coach.
- Tablets and sideways phones have their own layout: a rail on the left with Log in it, cards side by side, and bigger plates. A finished set at a lighter weight no longer lowers the next set.

## To do

**Play Store release, in this order** (details in [`mobile/RELEASE.md`](mobile/RELEASE.md))

- [x] Put the new start page live: `android-app` merged into `main` on 2026-12-23.
- [ ] Build the `.aab` again. The file built on 2026-12-24 is out of date since the redesign of 2026-12-25. The website part that "Say it or paste it" needs is live. Build again whenever anything under `mobile/` or `src/lib` changes.
- [ ] Back up the upload key off this laptop: `~/progresshub-upload-key.jks` and `mobile/android/keystore.properties`. Never commit either.
- [ ] Set up the support@progresshub.space mailbox, or pick another address. It can't receive mail now, and the live privacy page shows it.
- [x] Check the app offline on a phone. Offline on 2026-12-24 with airplane mode: a set logged with no signal survives a restart and is sent once back online. TalkBack was checked on the tablet the same day.
- [ ] Play Console: create the app and upload `mobile/android/app/build/outputs/bundle/release/app-release.aab` to Internal testing.
- [ ] Copy the SHA-1 from Play Console → App signing and add a second Android client in Google Cloud. Google sign-in fails in the Play version until then.
- [ ] Test Google sign-in in the version installed from Play.
- [ ] When the app is public on Play, put its address in `PLAY_URL` in `src/lib/store.ts`. The buttons on both landing pages say "soon" until then.
- [ ] Make a Google test account with sample logs for Play's reviewers.
- [ ] Retake the store screenshots: the app looks different since 2026-12-25.
- [ ] Fill in the store listing and App content forms. Text and pictures are in `mobile/store/`, form answers in `mobile/RELEASE.md`.
- [ ] If the Play account is personal and newer than November 13, 2023: 12 testers for 14 days, then apply for production.

**Website and app**

- [x] Check the live site after the December 2026 release (2026-12-24, Chrome at phone size, a private dummy account): sign out, the Back button after signing in, logging a workout, and the menus all pass.
- [ ] Try the live site in Safari, Firefox and on a real phone, and sign in with Google there. The dummy account can't test Google.
- [x] Fix the React hydration warning (#418) on Fit pages when reduced motion is on.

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
