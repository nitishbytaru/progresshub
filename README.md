<div align="center">

# progresshub

**One number a day toward 500K impressions on X. One log for your training, weight and food.**

Two products, one account, on the web and on Android.

[progresshub.space](https://progresshub.space) · [X impressions](https://x.progresshub.space) · [Fit](https://fit.progresshub.space)

<img src="docs/screenshots/hub.webp" alt="The progresshub start page: a wheel that is half racing tyre for X and half bumper plates for Fit" width="100%">

</div>

| Product | What it is for | Address |
|---|---|---|
| **progresshub X** | Log your X impressions daily, see when you will reach 500K, and race other creators to the same finish line | [x.progresshub.space](https://x.progresshub.space) |
| **progresshub Fit** | Log workouts, weight and food, and get told what to train next | [fit.progresshub.space](https://fit.progresshub.space) |
| **Android app** | Both products in one app. Finished, not on Google Play yet | [`mobile/`](mobile/) |

> Every screenshot here uses made-up sample data.

## Contents

1. [Features: progresshub X](#progresshub-x)
2. [Features: progresshub Fit](#progresshub-fit)
3. [Features: Telegram bots, Android and accounts](#everywhere-else)
4. [Technology](#technology)
5. [Under the hood](#under-the-hood)
6. [Project status](#project-status)
7. [Run it locally](#run-it-locally)

---

# Features

## progresshub X

Everyone races to the same goal, 500,000 impressions, so the numbers compare like with like.

<img src="docs/screenshots/x-landing.webp" alt="Landing page: One finish line, 500K" width="100%">

### Log once a day

<img src="docs/screenshots/x-log.webp" alt="Daily log window with the total, the gain since yesterday and the last seven days" width="360" align="right">

- Copy your total from X analytics and save it. The app never touches your X account.
- See the gain straight away, next to your last seven days.
- Open the log from a button on every page.
- Add or correct any day in the last 365.
- Impossible numbers are refused with a clear reason, such as a total lower than yesterday's.
- Visitors can check their rank from the landing page before signing up. The number is waiting for them after sign-in.

<br clear="right">

### Analytics

<img src="docs/screenshots/x-analytics.webp" alt="Analytics: the lap to 500K, two pace dials and the projection chart" width="100%">

- **Your lap:** the road to 500K drawn as a race circuit, with your car where you are now.
- **Finish date:** two forecasts, from your last 7 days and your last 28.
- **Projection chart:** your total, each day's gain, and the dashed line to 500K.

**Daily gains** groups your days into weeks. Purple is your best day ever, green is a good day, yellow is a slow one.

<img src="docs/screenshots/x-gains.webp" alt="Daily gains for the week, with the four weeks before it" width="100%">

**Beat your deadline** lets you pick a day and shows what you need daily, raced against your real pace.

<img src="docs/screenshots/x-deadline.webp" alt="Deadline card: 2,172 a day needed, current pace 4,955, 53 days early" width="100%">

### Leaderboard

<img src="docs/screenshots/x-leaderboard.webp" alt="Leaderboard of creators racing to 500K" width="100%">

- Rank, progress, latest gain, 7-day pace and streak for every creator.
- Search for any creator.
- Creators who reached 500K move to a finishers list.
- Creators who haven't logged for more than 3 days move to an inactive list, so the board stays live.

### Share cards for X

<img src="docs/screenshots/x-share.webp" alt="Six share cards: progress, target, streak, rank, gain and milestone" width="100%">

Six cards, drawn from your own numbers: **Progress, Target, Streak, Rank, Gain** and **Milestone**. Each comes with up to three post texts to choose from and edit. When the link is posted, X shows the same card as a picture:

<p align="center"><img src="docs/screenshots/x-card.webp" alt="The 1200 by 630 card X shows under a progresshub link" width="70%"></p>

### Public creator pages

Each public creator gets a page at `/u/<handle>`: place on the grid, best day, streak, milestones, momentum and an invitation to race them. Visitors don't need an account.

<img src="docs/screenshots/x-public.webp" alt="A public creator page" width="100%">

### On a phone

| Analytics | Log | Leaderboard |
|:---:|:---:|:---:|
| <img src="docs/screenshots/phone-x-analytics.webp" alt="Analytics on a phone" width="250"> | <img src="docs/screenshots/phone-x-log.webp" alt="Daily log on a phone" width="250"> | <img src="docs/screenshots/phone-x-leaderboard.webp" alt="Leaderboard on a phone" width="250"> |

---

## progresshub Fit

Sets, food and weight in one log, with last time's numbers always there to beat.

<img src="docs/screenshots/fit-landing.webp" alt="Fit landing page: Beat last time" width="100%">

### Home

<img src="docs/screenshots/fit-home.webp" alt="Fit home: this week on a barbell, what to train next, weight and gym streak" width="100%">

- **This week:** every gym day adds a plate to the bar, coloured by muscle.
- **Train next:** the muscles to train, and how long they have rested. You can skip one.
- **Weight:** the latest weigh-in, the 30-day change and the distance to your goal.
- **Gym streak:** weeks in a row with at least one session. Tap for a calendar.

### Log a workout, set by set

**1. Tap what you train.** Eight muscle groups, front and back. The app points out a muscle you trained yesterday, already did this week, or haven't done for two weeks.

<img src="docs/screenshots/fit-muscles.webp" alt="Two bodies to tap, with shoulders and chest picked" width="100%">

**2. Pick an exercise.** 648 are built in, each with photos of the start and end position. The ones you do most come first, and you can add your own.

<img src="docs/screenshots/fit-session.webp" alt="Exercise cards with last time's weight and reps" width="100%">

**3. Beat last time.** Turn the plate to set the reps. Each set stands beside the same set from your last session, with an arrow when you beat it.

<img src="docs/screenshots/fit-set.webp" alt="Overhead press: two sets heavier than last time, the third ready to log" width="100%">

- Finish a set lighter when you fall short, and it is saved as a drop set.
- Planks and other holds have a timer.
- Repeat a whole earlier workout in one tap.
- Work in kilograms or pounds.
- A half-finished day is kept on the device, so closing the page loses nothing.

**Or say it.** Type, paste or speak a workout in your own words. It becomes sets for you to check, and nothing is saved until you add them.

<img src="docs/screenshots/fit-say.webp" alt="Say it or paste it: a workout typed in plain words" width="100%">

### Food

<img src="docs/screenshots/fit-food.webp" alt="Food diary with rings for calories, protein, carbs and fiber" width="100%">

- Rings for calories, protein, carbs and fiber, with what is left today in the middle.
- 179 built-in foods in home-style portions, Indian dishes included, plus your own.
- **Describe** a meal in plain words, such as "2 rotis, dal and a bowl of curd", and check the result before saving.
- Copy a meal from the day before.

<img src="docs/screenshots/fit-food-add.webp" alt="Adding food to dinner: browse, describe or custom" width="100%">

### Coach

<img src="docs/screenshots/fit-coach.webp" alt="Coach: the week plan, a chat and a meal plan" width="100%">

- **Week plan:** Monday to Saturday, planned around what you really did. Sunday is always off.
- **Ask Coach:** ask why, or ask for a change. Coach proposes it, and you apply, discard or undo it.
- **Meals:** list what you have at home and get dishes for the meals left today, with a warning if protein or calories fall short.

### Me: your targets

<img src="docs/screenshots/fit-me.webp" alt="Profile: gym days by muscle, and the distance from current to target weight" width="100%">

Set your goal, pace, diet and activity. Fit works out your daily calories, protein, carbs and fiber, and corrects them as it learns what you really burn.

### On a phone

| Home | Muscles | Food | Coach |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/phone-fit-home.webp" alt="Fit home on a phone" width="200"> | <img src="docs/screenshots/phone-fit-muscles.webp" alt="Muscle picker on a phone" width="200"> | <img src="docs/screenshots/phone-fit-food.webp" alt="Food on a phone" width="200"> | <img src="docs/screenshots/phone-fit-coach.webp" alt="Coach on a phone" width="200"> |

---

## Everywhere else

### Telegram bots

One bot per product. Link it with one tap, then log by message.

| Bot | You send | It does |
|---|---|---|
| **X** | `28,400` · `+1.2k yesterday` · `3 lakh` | Logs a total or a gain, after you confirm |
| **X** | `when will I hit 500K?` · `my rank` | Answers from your logs |
| **Fit** | `72.4` · `w 160 lb yesterday` | Weigh-in |
| **Fit** | `gym chest triceps` · `rest day` | Gym or rest day |
| **Fit** | `lunch 2 roti dal curd` | Food, with calories worked out |
| **Fit** | `today` | Calories, protein, weight and gym week |

The X bot also sends a daily reminder if you haven't logged. A WhatsApp bot for X is built but not open yet; creators can vote for it on their profile.

### Android app

- The same account and the same numbers as the website.
- Opens on the product you used last, with an animated switch between the two.
- Workouts work without signal: sets stay on the phone and are sent later.
- Its own layout for tablets and sideways phones.
- Left on the website for now: meal prep, applying Coach's changes, creating exercises and foods.

### Account and privacy

- One sign-in covers both products.
- Creators can be reported from their page, and Coach's replies from the chat.
- Clear all Fit logs, or delete the whole account, from inside the app.
- Fit data is private to its owner. X progress is public, because the race is.

---

# Technology

| Layer | What is used | Why |
|---|---|---|
| Web framework | **Next.js 16** (App Router, Cache Components), **React 19**, TypeScript | Static shells load at once and personal data streams in |
| Styling | **Tailwind CSS v4**, shadcn/ui on Base UI | Two themes from CSS variables, never mixed |
| Motion | **Motion**, CSS animations | Respects "reduce motion" |
| Charts and drawings | Hand-written **SVG**, no chart library | The same shapes are drawn on web, Android and share cards |
| Database and sign-in | **Supabase**: Postgres, Auth, Row Level Security | Permissions live in the database, not only in the app |
| Android | **React Native 0.88** (CLI, no Expo), React Navigation, AsyncStorage | Imports the website's own logic |
| AI | **Groq**, running `openai/gpt-oss-20b` in JSON mode | Fast and cheap for short, structured answers |
| Bots | **grammY** (Telegram), WhatsApp Cloud API | Webhooks on the same server |
| Share images | `next/og` | PNG cards drawn on request |
| Hosting | **Vercel**, with cron jobs for reminders | Pushing to `main` deploys |
| Tests | Jest for the app and the shared rules | |

The two designs are written down: **Race Day** for X in [`DESIGN.md`](DESIGN.md), **Bumper Plates** for Fit in [`FIT-DESIGN.md`](FIT-DESIGN.md).

---

# Under the hood

## The big picture

```mermaid
flowchart LR
  Web["Browser"] --> Proxy["src/proxy.ts<br/>picks the product, checks sign-in"]
  Proxy --> Hub["Chooser"]
  Proxy --> X["progresshub X"]
  Proxy --> Fit["progresshub Fit"]
  App["Android app"] -- "logs, food, sets" --> DB
  App -- "Coach, Say it, Telegram link" --> API["/api/mobile"]
  TG["Telegram"] --> Hooks["Bot webhooks"]
  Cron["Vercel Cron"] --> Hooks
  X --> Lib["src/lib<br/>shared rules"]
  Fit --> Lib
  API --> Lib
  Hooks --> Lib
  Lib --> DB[("Supabase Postgres<br/>Row Level Security")]
  Lib --> AI["Groq"]
```

**One set of rules.** Pace, streaks, targets and set logic are pure TypeScript functions in `src/lib`. The website, the Android app and the bots all import them, so one account shows the same numbers everywhere.

**One deployment, three sites.** `src/proxy.ts` reads the host name, sends each request to the right product, refreshes the session and checks sign-in. A cookie shared by all subdomains keeps you signed in on both products, and another remembers which one you used last.

## progresshub X

### Pace and the finish date

<img src="docs/screenshots/x-forecast.webp" alt="Two pace dials and the projected line to 500K" width="100%">

You log a running total. Everything else is worked out from it in [`progress.ts`](src/lib/progress.ts):

```text
pace(N days) = (latest total − total N days earlier) ÷ days between them
days left    = ⌈(500,000 − latest total) ÷ pace⌉
finish date  = latest log + days left
```

In the screenshot, 208,514 to go at 4,955 a day is 43 days: Feb 6. The 7-day pace reacts quickly and the 28-day pace is steadier, so both are shown. With no gain there is no forecast, rather than a silly one.

### Missed days stay honest

If you skip days, the gain is spread evenly over the gap. Three days at once don't turn into one fake record. Weekly totals fill the gap the same way, and a week still running is compared with the same days of the week before.

### Day colours

`laps()` borrows motor racing's timing colours:

| Colour | Rule |
|---|---|
| 🟣 Purple | Your biggest daily gain ever |
| 🟢 Green | More than the log before, or at least your average day |
| 🟡 Yellow | Neither |

### Deadline

```text
needed a day = (500,000 − total) ÷ days left
```

Today still counts as a day you can earn. Unlogged days before it don't.

### Leaderboard in one query

The board is a Postgres view, so it is never out of date. Streaks use the **gaps and islands** method:

```sql
entry_date - row_number() over (partition by user_id order by entry_date)
```

Days in a row give the same result, so each streak becomes one group to count. The view runs with the reader's own permissions (`security_invoker`), so private profiles never leak through it.

### Rules checked at each layer

Totals can only rise, stop at 500,000, and must fit between the logs on either side. The form checks this for instant feedback, the server checks it again before saving, and the database refuses totals outside 1 to 500,000.

### Share cards that never go stale

The card's address contains a version built from the latest log, total, streak and rank. Any change makes a new address, so X fetches a new picture. The animated card in the app and the PNG are built from the same data. The server only downloads profile photos from Google's photo hosts.

## progresshub Fit

### What to train next

<img src="docs/screenshots/fit-next.webp" alt="Train next: shoulders, 7 days ago, and chest, 4 days ago" width="420" align="right">

With a week plan, Home shows its next unfinished session. Without one, muscles are ranked by how long they have rested; a tie goes to the one trained less in 30 days.

The plan refits itself. Swap or skip a session and [`fit-coach-plan.ts`](src/lib/fit-coach-plan.ts) rebuilds the rest of the week:

1. Lock the days that already happened.
2. Spread the remaining sessions over the open days.
3. Give each day the most rested pairing, such as chest + triceps.
4. Never repeat a muscle from the day before.

This works without AI, so there is always a plan.

<br clear="right">

### Calorie targets that learn

<p align="center"><img src="docs/screenshots/fit-targets.webp" alt="Daily targets: burn 2,677, eat 2,127, with protein, carbs and fiber" width="420"></p>

It starts from a formula ([`fit-nutrition.ts`](src/lib/fit-nutrition.ts)):

```text
BMR  = 10 × kg + 6.25 × cm − 5 × age
       + 5 (male) or − 161 (female)
burn = BMR × activity (1.2 to 1.9)
eat  = burn ± weekly goal in kg × 7,700 ÷ 7
```

That is the Mifflin-St Jeor equation. Once there are at least 10 days of food and enough weigh-ins, the **observed burn** replaces it:

```text
burn = average eaten − weight change × 7,700 ÷ days
```

It compares the average of the first and last seven days of weigh-ins, so one odd morning doesn't move it.

| Target | Rule |
|---|---|
| Protein | 2.0 g per kg when losing fat, otherwise 1.8 g |
| Fat | 25% of calories |
| Carbs | The calories left over |
| Fiber | 14 g per 1,000 kcal, at least 25 g |
| Safety floor | Never below BMR × 1.1 or 1,500 kcal (male) / 1,200 kcal (female), whichever is higher |
| Muscle gain | At most 500 kcal over the burn |

These numbers always come from code. The AI never sets a target.

### Beating last time

Sets are compared in order: estimated one-rep max, then total work (weight × reps), then reps. The estimate is the **Epley formula**:

```text
one-rep max = weight × (1 + reps ÷ 30)
```

The next set starts from the same set last time. If you changed the weight today, it starts from that instead.

**Favourites first.** Each day you do an exercise adds a point, and a point is worth half after 60 days. Your current routine rises and old habits fade.

**Drop sets and long holds.** Pieces of one set share a set number. A plank over 100 seconds is stored as several rows and joined again on screen.

### AI that can't break anything

```mermaid
flowchart LR
  T["Your words"] --> P{"Can plain code<br/>read it?"}
  P -- yes --> C["Check in code"]
  P -- no --> G["Groq<br/>returns JSON only"]
  G --> V["Clean, limit and<br/>match to known items"]
  V --> C
  C --> U["You confirm"]
  U --> S[("Saved")]
```

| Feature | The AI does | Code does |
|---|---|---|
| Telegram messages | Picks an intent when the parser can't read it | Parses clear messages first, writes every reply, waits for a tap to save |
| Say it or paste it | Splits the text into exercises and sets | Matches names to the library, drops impossible sets, asks when unsure |
| Describe a meal | Lists foods and amounts | Swaps in the app's own values when names match closely (Jaccard score of 0.6 or more) |
| Week plan | Suggests the open days | Fixes back-to-back muscles, locks past days, fills gaps, takes over if the AI is down |
| Meal plan | Suggests dishes | Flags ingredients you didn't list and works out shortfalls |
| Ask Coach | Replies and proposes a change | Checks it before showing it and again before applying it |

- Names, emails and handles are never added to what the AI is sent.
- Each person gets 30 Coach requests and 40 meal requests a day, counted inside the database so it can't be reset.

### Offline workouts on Android

```mermaid
sequenceDiagram
  participant You
  participant Phone
  participant Server
  You->>Phone: Log a set
  Phone->>Phone: Save it at once
  Phone--xServer: No signal
  Note over Phone: Kept, marked as waiting
  Phone->>Server: Signal is back: send the day
  Server-->>Phone: Saved
```

Each set gets its ID on the phone, so sending it twice can't create it twice. Before sending, the phone checks which sets were deleted on another device, so they don't come back. Changes made during a save are kept and sent next.

## Data model

| Table | One row per | Holds |
|---|---|---|
| `profiles` | person | X handle, name, photo, public or private |
| `progress_entries` | person and day | Running total of impressions |
| `leaderboard` (view) | creator | Latest total, 7-day pace, streak, latest gain |
| `fit_profiles` | person | Body, goal, diet, activity |
| `weight_logs` | person and day | Weight, gym or rest, muscles trained |
| `workout_sets` | set | Exercise, set number, reps, weight |
| `food_logs` | food eaten | Meal, servings, calories, protein, carbs, fat, fiber |
| `custom_exercises`, `custom_foods` | item | Your own exercises and foods |
| `coach_week_plans` | person and week | Seven planned days |
| `coach_meal_preps`, `coach_chats` | person and day | Ingredients and dishes, the chat |
| `ai_usage` | person, day and kind | AI requests used |
| `telegram_links`, `fit_telegram_links` | person | The linked chat and time zone |

Weights are always stored in kilograms. Pounds are only for display and typing.

## Security

- **Row Level Security** on every table. Fit rows can only be read and changed by their owner.
- **Bot linking** uses one-time codes that expire after 10 minutes. Only their SHA-256 hash is stored.
- **Webhooks and cron jobs** check a secret, and repeated deliveries are ignored.
- **The Android app** holds no private keys. AI and bot keys stay on the server.
- **Deleting an account** removes every row tied to it, through a database function that can only act on the person calling it.

## Where things are

```text
src/
  proxy.ts            Picks the product by host, checks sign-in
  app/(hub)           The chooser
  app/(main)          progresshub X
  app/(fit)           progresshub Fit
  app/api             Bots, reminders and the Android app's routes
  components/         UI, grouped by product
  lib/                Shared rules, AI, bots and database access
mobile/               The Android app
supabase/migrations/  The database schema, in order
docs/screenshots/     The pictures on this page
```

---

# Project status

The website is live. The Android app is finished and waiting for its Google Play release.

**Left for the Play release** (steps in [`mobile/RELEASE.md`](mobile/RELEASE.md))

- [ ] Back up the upload key outside the laptop
- [ ] Build a new `.aab` and retake the store screenshots; both are from before the December 25 redesign
- [ ] Check the new screens on a tablet, in pounds, and without a weight goal
- [ ] Set up the support@progresshub.space mailbox
- [ ] Create the app in Play Console and upload it to internal testing
- [ ] Add a Google client for Play's signing key, then test sign-in
- [ ] Fill in the store listing and forms, and make a reviewer account
- [ ] Run the 12-tester, 14-day closed test, if Google asks for it
- [ ] Put the Play address in `src/lib/store.ts`

**Left on the website**

- [ ] Test in Safari, Firefox and on a real phone, including Google sign-in

**Ideas, not decided:** five of the share cards in the Race Day look, a Fit landing page for signed-in visitors, saving the 500K deadline to the account instead of the browser, and hiding a creator from the leaderboard on the website.

---

# Run it locally

You need **Node.js 22.11 or newer** and a **Supabase project** of your own.

**1. Get the code**

```bash
git clone https://github.com/nitishbytaru/progresshub.git
cd progresshub
npm install
```

**2. Create the database.** This applies `supabase/migrations/` to the project you link:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

Then turn on Google sign-in in Supabase under Authentication.

**3. Add your keys** in `.env.local`. Never commit this file.

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

**4. Start it**

```bash
npm run dev
```

| Open | To see |
|---|---|
| http://localhost:3000 | progresshub X |
| http://fit.localhost:3000 | progresshub Fit |
| http://progresshub.localhost:3000 | The chooser |

**5. Check a change**

```bash
npm run lint && npx tsc --noEmit && npm run build
```

<details>
<summary><b>Optional settings</b></summary>

| Feature | Variables |
|---|---|
| Site addresses and shared sign-in | `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_FIT_URL`, `NEXT_PUBLIC_COOKIE_DOMAIN` |
| AI features | `GROQ_API_KEY` |
| Bots and reminders | `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` |
| X Telegram bot | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` |
| Fit Telegram bot | `TELEGRAM_FIT_BOT_TOKEN`, `TELEGRAM_FIT_WEBHOOK_SECRET`, `NEXT_PUBLIC_TELEGRAM_FIT_BOT_USERNAME` |
| WhatsApp bot | `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_REMINDER_TEMPLATE`, `WHATSAPP_REMINDER_TEMPLATE_LANG` |
| Google Analytics | `NEXT_PUBLIC_GA_MEASUREMENT_ID` |

To run a bot locally, set `TELEGRAM_DEV_BOT_TOKEN` or `TELEGRAM_FIT_DEV_BOT_TOKEN`, then use `npm run bot:dev` or `npm run fitbot:dev`.

</details>

<details>
<summary><b>Android app</b></summary>

```bash
cd mobile
npm install
npm start            # keep this running
npm run android      # in a second terminal, with a phone or emulator connected
```

Run its checks with `npm test && npm run lint && npx tsc --noEmit`.

More: [`mobile/README.md`](mobile/README.md) for the code, [`README.android.md`](README.android.md) for the plan, [`mobile/RELEASE.md`](mobile/RELEASE.md) for releasing.

</details>

<details>
<summary><b>Deploying</b></summary>

- Pushing to `main` deploys the website on Vercel.
- Database migrations are applied separately with `npx supabase db push`.
- `vercel.json` schedules the daily reminders for 15:30 UTC.

</details>

---

Exercise photos: [free-exercise-db](https://github.com/yuhonas/free-exercise-db), public domain (The Unlicense).
