# progresshub on Android

One Android app that holds both products: the X impressions tracker and progresshub fit. It is built in `mobile/`; this file is the plan it follows. To release it, see `mobile/RELEASE.md`.

Version 1 leaves these on the website: meal prep, applying the coach's plan edits, adding your own exercises and foods, and WhatsApp.

## The app

One Play Store app, one Google sign-in, two sections.

Opening the app is the same choice as progresshub.space. The left section is the impressions tracker (today on `x.progresshub.space`). The right section is fit (today on `fit.progresshub.space`). The account is the one that already exists in Supabase. A person who uses both on the web uses both in the app with no second signup.

The website stays up. Public creator pages (`progresshub.space/u/…`), share images, the Telegram bots, the WhatsApp bot, and the reminder crons need a server. The app is the logged-in product. It does not replace those.

## How it is built

**React Native CLI (not Expo), talking to the existing Supabase project.**

The rules that already live in TypeScript move across: pace and the 500K date (`src/lib/progress.ts`), weight units and plate colours (`src/lib/fit-units.ts`), streaks, food totals. Screens are drawn again for a phone. Web components, the two host layouts, and `src/proxy.ts` stay on the website.

Supabase Row Level Security stays the permission check. The app uses the anon key and the signed-in user, the same way the browser does. Service-role keys, Groq, and bot tokens never ship inside the app.

Google sign-in uses Google's account picker inside the app and hands its token to Supabase; no browser opens. Google Cloud needs an Android OAuth client for each signing key (package name + SHA-1). Session storage is the device, not the `.progresshub.space` cookie.

Each section keeps the design it already has. Impressions use Race Day (`DESIGN.md`: plain black, white, timing colours for gains). Fit uses Bumper Plates (`FIT-DESIGN.md`: pure black, chalk, plate colours for muscles). The chooser is the only screen that shows both.

## What is in the first version

Impressions, matching the signed-in site:

- Daily progress: log today’s total, see the change
- Analytics: pace, estimated 500K date, the charts that are on the site
- Leaderboard
- Share: the card the site already generates, then the Android share sheet
- Profile: handle, name, public page on or off, delete account
- Connect: link the existing Telegram bot, and WhatsApp where the site already offers it

Fit, matching the signed-in site:

- Home: this week on the bar (tap a day to edit it), what to train next, weight, gym streak and a calendar of gym days
- Log: gym or rest, tap the muscles on a body, then one exercise at a time with sets logged live; weigh in at any time
- Food: meals in plain words, calories and protein
- Coach: the week plan and the chat
- Me: unit, goal, clear data

Onboarding for a new impressions user still asks for the X handle before Daily progress.

Rest days stay “No gym today”. The app does not track sleep.

## What stays on the website

- The public page for a creator, so a link posted on X still opens in a browser
- Share-card images
- Both Telegram bots and the WhatsApp bot
- Daily reminder crons
- The coach model call (the app sends the message to the existing API, it does not call Groq itself)
- The marketing pages on `progresshub.space`, `x.progresshub.space`, and `fit.progresshub.space`

## Screens

```
Sign in with Google
        │
        ▼
   Chooser
   ┌────┴────┐
   ▼         ▼
X section   Fit section
Log         Home
Analytics   Log
Ranks       Food
Share       Coach
Connect     Me
Profile
```

An `X | Fit` switch at the top left moves between the two sections without signing out. Both sections stay open, so half-typed logs survive a switch. The chooser shows on first launch only; after that the app opens on the section used last. On Profile and Me the back arrow has the left side, so the switch sits on the right.

## Build order

Each step is usable on a device before the next one starts.

1. **Shell.** React Native CLI app, Google sign-in against the current Supabase project, chooser, sign out.
2. **Impressions log.** Read and write `progress_entries`. Daily progress matches the site for the same account.
3. **Impressions around the log.** Analytics, leaderboard, profile, onboarding handle.
4. **Fit log.** Weigh-in, gym or rest, muscles, this week on Home. Same `weight_logs` rows as the site.
5. **Fit food, sets, Me.**
6. **Share and Connect.** Share sheet, Telegram link for both products, WhatsApp for impressions.
7. **Coach.** Plans and chat through the existing server routes.
8. **Play Store.** App icon, screenshots of both sections, internal testing track, then production.

## Checks before calling a step done

- The same account shows the same numbers on the phone and on the website.
- Logging on the phone shows up on the website after refresh, and the other way around.
- A signed-out phone cannot read a private profile.
- Impressions never use plate colours. Fit never uses lime.
- Airplane mode shows the last loaded day and a clear “not saved” state. It does not pretend a log succeeded. A workout is the exception: its sets stay on the phone and are sent later.

## Left until you ask

- iOS
- Push notifications as a replacement for the Telegram nudge
- Offline logging for impressions and food (workouts already sync later)
- Home-screen widgets
- A second Play Store listing

## Decisions to confirm

1. React Native CLI is the app toolkit, and the website remains the server.
2. Version 1 includes every signed-in surface on the website: impressions and fit, through Coach, Connect, and Share.
3. The app lives in `mobile/`. It is a React Native CLI project (`space.progresshub.app`).

Run it with an emulator or a phone plugged in:

```bash
cd mobile
npm start
npm run android
```

Coach replies and Telegram linking call `https://x.progresshub.space/api/mobile/…`, which is live. Logs, food, sets, the leaderboard, and profile go straight to Supabase.
