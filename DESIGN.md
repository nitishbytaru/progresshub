---
name: Race Day
colors:
  # Black family
  canvas: '#000000'
  surface: '#000000'
  surface-container-lowest: '#000000'
  surface-container-low: '#000000'
  surface-container: '#000000'
  surface-container-high: '#000000'
  surface-container-highest: '#000000'
  track: '#2b2b2b'
  hover: '#ffffff0d'
  on-surface: '#ffffff'
  on-surface-variant: '#ffffffb3'
  outline: '#ffffff29'
  outline-variant: '#ffffff14'
  # White family (text, icons, chips. Never card, table or panel fills)
  inverse-surface: '#ffffff'
  inverse-surface-dim: '#f4f4f5'
  inverse-surface-variant: '#e8e8ea'
  on-inverse-surface: '#000000'
  on-inverse-surface-variant: '#000000a6'
  inverse-outline: '#0000001f'
  # White is the action colour
  primary: '#ffffff'
  on-primary: '#000000'
  primary-hover: '#e4e4e4'
  primary-pressed: '#c8c8c8'
  primary-soft: '#ffffff1a'
  focus-ring: '#ffffff'
  # Timing colours: daily gains only
  lap-best: '#bd72ff'
  lap-faster: '#2fd06b'
  lap-slower: '#ffd23c'
  # Subject colours: what a visual is about (same as its share card)
  distance: '#4aa3ff'
  distance-dim: '#377abf'
  days: '#ff9f1c'
  deadline: '#ff6f61'
  rank: '#2ed3c6'
typography:
  race-display:
    fontFamily: Saira Condensed
    fontSize: 7.5rem
    fontWeight: '800'
    lineHeight: 0.85
  headline-xl:
    fontFamily: Saira
    fontSize: 3rem
    fontWeight: '700'
    lineHeight: 3.5rem
    letterSpacing: -0.03em
  headline-xl-mobile:
    fontFamily: Saira
    fontSize: 2.25rem
    fontWeight: '700'
    lineHeight: 2.75rem
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: Saira
    fontSize: 2rem
    fontWeight: '700'
    lineHeight: 2.5rem
    letterSpacing: -0.025em
  headline-lg-mobile:
    fontFamily: Saira
    fontSize: 1.5rem
    fontWeight: '600'
    lineHeight: 2rem
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Saira
    fontSize: 1.25rem
    fontWeight: '600'
    lineHeight: 1.75rem
    letterSpacing: -0.015em
  body-lg:
    fontFamily: Saira
    fontSize: 1rem
    fontWeight: '400'
    lineHeight: 1.5rem
    letterSpacing: -0.01em
  body-md:
    fontFamily: Saira
    fontSize: 0.875rem
    fontWeight: '400'
    lineHeight: 1.375rem
    letterSpacing: -0.005em
  body-sm:
    fontFamily: Saira
    fontSize: 0.75rem
    fontWeight: '400'
    lineHeight: 1.125rem
    letterSpacing: '0'
  metric-display:
    fontFamily: Saira Semi Condensed
    fontSize: 2.25rem
    fontWeight: '600'
    lineHeight: 2.5rem
    letterSpacing: -0.04em
  metric-display-mobile:
    fontFamily: Saira Semi Condensed
    fontSize: 1.75rem
    fontWeight: '600'
    lineHeight: 2rem
    letterSpacing: -0.03em
  metric-stat:
    fontFamily: Saira Semi Condensed
    fontSize: 1.125rem
    fontWeight: '500'
    lineHeight: 1.5rem
    letterSpacing: -0.02em
  label-mono:
    fontFamily: Saira Semi Condensed
    fontSize: 0.75rem
    fontWeight: '500'
    lineHeight: 1rem
    letterSpacing: 0.04em
  label-ui:
    fontFamily: Saira
    fontSize: 0.8125rem
    fontWeight: '600'
    lineHeight: 1.125rem
    letterSpacing: 0.01em
rounded:
  sm: 0.25rem
  DEFAULT: 0.375rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-sm: 1rem
  margin: 2rem
  margin-sm: 1rem
  margin-lg: 3rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

The race to 500K, drawn as a race. Plain black, white road and type, and the three timing colours every motorsport fan reads without a legend. It replaced Midnight Lime on 2026-12-20: the user disliked the neon and wanted a theme built the way fit's Bumper Plates is, where colour is data. It covers the website (except `fit.`) and the X half of the Android app.

## Color

- **Black `#000000`** is every surface: page, cards, tables, inputs, modals. No blue tint, grey panels or gradients (user decision). Hairline borders separate things.
- **White `#ffffff`** is type and the action colour: primary buttons (black text), the selected option, focus. Every word and number stays white (or black on a filled colour).
- **`#2b2b2b`** is track only: road still to cover, empty bars.

### Timing colours: daily gains only

| Colour | Token | Means |
|---|---|---|
| Purple `#bd72ff` | `lap-best` | The best day ever |
| Green `#2fd06b` | `lap-faster` | Up on the log before, or your average day or better (user request, 2026-12-24) |
| Yellow `#ffd23c` | `lap-slower` | Neither |

The rule is `laps()` in `src/lib/progress.ts`, shared by website and app. Never use them for buttons, totals or decoration. Show the Best / Faster / Slower key where they appear, and say the word in the accessible label.

### Subject colours: what a visual is about

User request, 2026-12-20: the app looked only white. Each subject takes the colour of the share card on the same subject, so a screen and the card posted from it match.

| Colour | Token | Subject |
|---|---|---|
| Blue `#4aa3ff` | `distance` | How far you are: the circuit, the share of 500K, pace dials, the total line and its forecast, your deadline lane, progress bars, the open phone tab ("you are here") |
| Dim blue `#377abf` | `distance-dim` | The quieter one beside it: the 28-day pace, other creators' bars |
| Orange `#ff9f1c` | `days` | Days logged: the days plate, streak flames, dots in the log calendar, the Logged tick |
| Coral `#ff6f61` | `deadline` | The day picked for 500K: its calendar icon, its calendar page and the lane it needs |
| Teal `#2ed3c6` | `rank` | Your place: your rank badge below the podium, your step on the public page |

- Timing colours say how a day went; subject colours say what you are looking at. The landing page's yellow, green and purple sectors are not used inside the app, because there the same three colours would also mean slower, faster and best.
- Marks only: fills, strokes, icons. Never text, buttons or page backgrounds. Text on a filled colour is black.
- Never the only cue: each has a label, a number, an icon or a position beside it. Every one is at least 3:1 on black and on the grey track.

### Exceptions, all user-approved

- Delete account: `--danger` `#dc2626`, irreversible actions only. One exception (user request, 2026-12-21): the small report flag at the right of each row on the Android leaderboard.
- Momentum card: ▲ green (`--trend-up`), ▼ red (`--trend-down`).
- Leaderboard places 1–3: gold, silver, bronze as a faint row tint and a solid badge.
- Share cards: one colour per card (see Components). Blue, orange, coral and teal are also the subject colours above; milestone gold appears nowhere else.
- Landing page (`/` on the X site, signed in or out; `/welcome` only redirects there): the road to 500K in three sectors, yellow to 250K, green to 375K, purple to 500K (see Components). The user asked for colour there on 2026-12-20. Buttons stay white, and the sectors stay on that page.
- "Buy the developer a coffee" panel on Profile: yellow `--coffee` with black type, nowhere else (user request, 2026-12-20).
- First-run tutorial: magenta `--tour-highlight`, in `src/components/tour/` only.

## Typography

- **Saira** for words.
- **Saira Semi Condensed** (`font-mono`) for numbers on the website, tabular.
- **Saira Condensed 800** (`font-race`) for the few biggest numbers; the Android app uses it for every number.

## Shape & Elevation

- 6px default radius, larger on big cards, full only on avatars and small tags. No coloured shadows or glows.

## Signatures

- **The circuit** (`src/lib/circuit.ts`; `Circuit` on web and Android): one closed lap is 500K. Blue road is covered, grey is left, the dot is today, the chequered line is the finish. One per screen, always beside the real number. On the landing page the covered road is painted in its sectors.
- **The kerb:** a solid strip along the foot of a day in its timing colour.
- **The chequered flag:** the crossing into X, the finish line closing the bar on the share card, the finish on the landing page, the Finished icon on the leaderboard, the finish line of the deadline lanes, and the end of every lane to 500K. Nowhere else.

## Components

- **Buttons** (`src/components/ui/button.tsx`): primary is a white fill with black text; outline is transparent with a hairline border. Page actions are 40px tall. Focus is a white border and ring. `--danger` only on irreversible actions.
- **Inputs** (`src/components/ui/input.tsx`): hairline border, 16px text on phones, white border on focus.
- **Panels:** solid black, hairline border, 12px radius. Never nested.
- **Say what a number is, on Android** (a first-time user's test, 2026-12-23): the big total says "impressions in total", the orange count "days logged", each forecast "At last 7 days' pace"; Daily gains compares finished days only, so an open day never looks like a crash; your place reads "You 4th", without an arrow.
- **App switch on Android** (`mobile/src/product.tsx`): the same as the website's (user request, 2026-12-21): logo, "progresshub X" or "progresshub FIT", and the two-arrow box, as one 48dp button. The last word shows the other app while it is held. Top left on main screens, top right where a back arrow has the left. On phones there is no page title beside it: X prints the page under the name, as on the website.
- **Android X screens** (`mobile/src/screens`): the website's Analytics, Ranks (leaderboard), Share and Profile, with the same subject and timing colours. A tap on a leaderboard row opens that creator's page inside the app (`creator.tsx`), built like the public creator page. The daily log is a full screen that slides up from the log plate (`log-plate.tsx`), which is smaller than the website's (user request, 2026-12-21): 56 by 54 with "Log" and a plus, then a 44 square with only the orange tick once today is logged. The tour (`mobile/src/tour.tsx`) shows each step in a window with a small demo instead of pointing at the page. No Buy the developer a coffee panel (Play Store rules). Both halves of the app fill the screen's width (user request, 2026-12-21): one column on phones, two (`Cols` in `mobile/src/ui.tsx`) from 700dp.
- **One second, then tap** (Android app, both halves; user decision, 2026-12-23): every card shows one fact, with one number and one visual, readable in a second. All other detail sits in a window that opens from the thing it belongs to. Nothing is deleted. Shared parts in `mobile/src/ui.tsx`: `Sheet` (the window), `TapCard` (the whole card is one button), `More` (small arrow in the title row: a tap opens more) and `Stat` (one row in a window). Never put a grid of stats on a page. Never build a second kind of window, and never use the plain Android pop-up: reports use `ReportSheet`, calendars a `Sheet` titled "Pick a day".
  - **Analytics:** circuit and total, the two pace meters, Your road, this week's gains as seven slanted slots, and the deadline as one date and one lane. Windows: the graph's key and next stop, exact gains and past weeks, date picker and both lanes.
  - **Ranks:** a row is place, photo, name, total and one thin bar. The three groups are one slanted switch, search is an icon that opens the field, and tapping your teal place plate scrolls to your row.
  - **No flat bars** (user request, 2026-12-25): how far someone is, is a lane with a car at the head of the road and the chequered line at 500K (`Track` in `mobile/src/track.tsx`, website `src/components/progress/race-track.tsx`: Ranks rows, Your pace, Your race; without the line for two paces or a gap). Shares of days are slanted orange blocks (`Blocks`). The deadline is a coral tear-off calendar page beside the days left.
  - **Creator:** the first screen (place, name, total, date, road), two small cards (gap to the next place, streak) and Daily gains. Windows: the total graph and milestones, the full grid with rivals, 28 days and the best day.
  - **Share:** one card at a time, six slanted picker plates in the share-card colours (the picked one filled), and one white Share button. This picker is the one place where subject colours mark a control.
  - **Profile:** the licence card, then one list of rows (`setting-row.tsx`, also used in Fit). Forms and explanations open in windows. **Sign out and erasing are never neighbours** (`account-end.tsx`, both halves; user request, 2026-12-24): Sign out is an outlined button of its own under the list and asks first; 56dp below it, a box with a `--danger` border holds Delete account.
- **Crossing to X** (`mobile/src/crossing.tsx`, Android only): a chequered flag ripples up the screen in seven strips, black follows with `500K` and its filling line, then the flag leaves off the top, to the sound of a car going past (`mobile/store/sounds/make.py`; muted on silent and vibrate). About a second; skipped when the phone removes animations.
- **Share cards** (`src/components/share/rich-card.tsx`): one bright number, then everything else at 55–75% white: a visual, one row of stats, a footer with the racers. No boxes inside the card and no number twice. **Progress** has the app's own race look (user-approved, 2026-12-20): the lap to 500K with today's dot on it, the total beside it, and two slanted plates under them in place of the stats row, solid blue for the share of 500K and outlined for the estimated finish (the streak when there is none). Never use a React fragment in this file: next/og lays its children out in a row. The hero and its visual share one colour per card (`src/lib/rich-card.ts`): progress blue `#4aa3ff`, target coral `#ff6f61`, streak orange `#ff9f1c`, rank teal `#2ed3c6`, milestone gold `#ffc83d`, and gain its timing colour. On the Share page the Share buttons are outlines; the white button is Post on X in the dialog. Post text lives in `src/lib/hooks.ts`.
- **Chooser** (`src/app/(hub)/hub/page.tsx`, `mobile/src/screens/Chooser.tsx`; redesigned 2026-12-24, user request: the sample week looked like a spreadsheet): one big wheel cut in two by a seam leaning 12°, drawn once in `src/lib/hub-wheel.ts` for both. The left half is a racing tyre with a week of laps on its sidewall and white spokes; the right half is a stack of bumper plates in the gym colours. No sample numbers. Each product has "Grow on X." or "Get fit." in its own face, three icons and its button (squared white for X, chalk pill for Fit), and all of it opens the product. Phones: two columns that meet at the seam; wide or sideways: the wheel in the middle with the words either side. The tyre rolls in, the plates drop on; on the website, pointing at a half turns it. The only page where both palettes meet.
- **Icon:** one for everything: a red point over two chalk chevrons on a `#141414` tile (fit's original mark), drawn in `src/components/shell/brand.tsx` and `src/app/icon.svg`, used by X, fit, the chooser and the Android app. Its colours belong to the mark only, never to X screens (user decision, 2026-12-20).
- **App switch** (`src/components/crossing/app-switch.tsx`), in both headers: the logo and name are the switch (user decision, 2026-12-20; a separate tyre-and-plate control was removed because it read as a second logo). "progresshub X" or "progresshub FIT" is one link with a small two-arrow box after it. On hover, focus and the way out, the last word changes to the app it opens and the arrows turn. Never add another logo or app icon beside it; the Analytics tab (Home in Fit) is the way home. Crossing covers the screen in about half a second, with a sound: bumper plates slam shut on the way to Fit, a chequered flag climbs on the way to X. The next page opens covered and clears. The scene colours are used nowhere else. Reduced motion gets a plain link.
- **Daily gains** (`src/components/progress/daily-gains.tsx`): one week of bars in their timing colours, the exact gain and an arrow (crown on the best day) above each. The week's total is a pit board: one flip card per digit, which turn when another week is picked. The weeks beside it are a timing tower that picks the week shown: the open one is lit, with a car beside it and a thicker bar, while the others are dimmed (never a filled white row: user feedback, 2026-12-20). Each bar is built from its days in their timing colours, as long as the week was good. Never a small calendar grid: its numbers can't be read on a phone.
- **Landing page** (`src/components/landing/landing.tsx`; redesigned 2026-12-20; it is the main address of the X site for everyone; signed-in visitors see a white "My race" plate in place of every log in and sign up, and "See your rank" opens the leaderboard): one lap of the circuit, driven by the scroll. The three sectors live in `src/components/landing/sectors.ts`: Log (yellow), Race (green), Post (purple). Headings are uppercase `font-race` with their key words in black on a slanted plate in the sector colour; buttons are slanted plates too, the main one white. `race-track.tsx` keeps the lap in view while you read: a timing tower on the left from lg, a slim bar under the header below it. The examples are the real components (Daily gains, the pace dials and forecast, all six share cards) and `grid-race.tsx` (six cars to a chequered line), fed with made-up numbers and labelled as sample data; there are no screenshots. The finish is a chequered line over one solid purple band with a huge black `500K` and a car that drives in: the only filled colour area on the site. The link preview is `public/landing/how-far-og.png` (user request, 2026-12-23), drawn from `scripts/link-card/card.html`: one question, "How far are you from 500K?", split by the chequered line, with the car on black and the answer on the finish purple. Nothing else goes on it. Give it a new name when it changes, because X keeps old ones. "Google Play" stands beside the main button in the hero and at the finish (`play-link.tsx`; "soon" until `PLAY_URL` in `src/lib/store.ts` is set). On phones it takes the place of "Check your rank" in the hero, so two buttons sit side by side.
- **Date field** (`src/components/progress/date-field.tsx`): the picked day as a button; the month calendar opens in a dialog and closes once a day is picked. Never leave a calendar open on a page (user decision, 2026-12-20). Used for the day to log and the 500K deadline, on every screen size.
- **Profile** (`src/app/(main)/(app)/profile/`): a race licence first (slanted photo, name in race type, teal place plate, the car on a blue straight to a chequered 500K line, three race numbers, each over its own slanted bar: days logged and the last seven days in orange, the road left in blue), then the big "Buy the developer a coffee" panel, then the settings panels in two columns on computers. Phones get their own, tighter layout: photo and name side by side, the place plate and join date on one row below, a coffee panel about a quarter of the screen tall, 16px panel padding, 24px panel titles and 44px buttons. Panel names are race type (`PanelHead`), never an icon tile beside a title. There is no Fitness card: the logo switches apps.
- **Public creator page** (`src/app/(main)/u/[handle]/`): a driver introduced to a rival. The slanted photo, the name as large as it fits and a teal place plate; the total over a road of 20 slanted blocks, one per 25K milestone, with the car at the head of the blue; their place on a starting grid seen from above (teal slot, leader in front); best day on a purple plate, streak in orange. It ends with two lanes, their car down the road and yours at the start, beside the white "Track your own", then a quiet "Report creator" for anyone signed in, except on their own page. A missing creator is an empty, dashed grid slot.
- **Top bar** (`src/app/(main)/(app)/layout.tsx`, `TopNav` in `src/components/shell/nav.tsx`): the app has three pages, so there is no sidebar (user decision, 2026-12-20). No line under any X header: the logo, the tab capsule and the photo float on the black page, as in Fit, and the app header scrolls away with it (user decision, 2026-12-20). From 1024px one 64px bar holds the logo and "progresshub X" (X in the race face, as Fit says "progresshub FIT") on the left, which switches to Fit, three tabs in the centre in one outlined capsule, the open one a white pill with black text (the same form as Fit's tabs, user decision, 2026-12-20), and the photo alone on the right, which opens Profile and Sign out. Connect is not a page: the Telegram card sits second on Profile and the WhatsApp vote further down (user decision, 2026-12-20). Its content lines up with the page (1200px). Smaller screens keep the bar without tabs and use the phone tab bar.
- **Phone tab bar** (`src/components/shell/nav.tsx`): three equal tabs (Analytics, Share, Ranks), the open one in white with a blue icon. No raised button in the bar.
- **Log button** (`src/components/progress/log-launcher.tsx`): logging is a once-a-day action, so it has no screen (user decision, 2026-12-20). A 76 by 68px plate, shaped like a race number, sits in the bottom right corner of every page, above the phone tabs: white with a black "Log today" strip over a big plus until today is logged, then a small (52px) black one with a thin border and just an orange tick; on phones that tick (44px) sits at the right end of the tab bar, so it covers nothing (user request, 2026-12-24). No date on it: a bare number read as a count (user feedback, 2026-12-20). It opens the log dialog, which closes on save (`log-form.tsx`, `log-gain.tsx`; redesigned 2026-12-21 so the gain shows while typing): the total stands in race type on a plain start line, no box; under it the gain since the log before flips up on the pit board (`pit-board.tsx`, shared with Daily gains) in its timing colour, with one short verdict ("Best day ever", "500 up on Dec 20") and a flag when it passes a 25K milestone; then its bar grows beside the last six logs, which are dimmed. The day sits in the title row, so on phones the gain and Save stay above the keyboard. A half-typed number is never an error. `?log=today` or `?log=YYYY-MM-DD` opens it from a link, and `/progress` redirects there. Analytics is the signed-in home and carries the circuit.
- **Leaderboard counts** (`src/app/(main)/(app)/leaderboard/board-stat.tsx`): racing (a car from above), finished (a chequered flag) and inactive (a stopwatch on pause) are three equal 44px icon buttons. Hover, focus or open turns one white and grows it to show the number and its meaning; on phones a tap does. The search box beside them works the same way and stays open while it holds text. The board has one order, closest to 500K, and no way to change it (user decision, 2026-12-20).
- **Header stats** (`src/components/progress/lap-hero.tsx`): the share of 500K and the days logged are slanted plates, like race broadcast graphics: the share solid blue, the days outlined in orange. Under each, ten slanted blocks: 50K each, and the last ten days (filled = logged, ringed = today still open). The only slanted shapes in the app.
- **Forecast** (`src/components/progress/pace-dials.tsx`): above the chart, one dial of 25 rev lights per pace (last 7 and last 28 days), lit up to the daily pace; the last light is the best day ever, so it is always purple. The finish day stands beside it in race type. The 7-day one is blue, the 28-day one dim blue, like their lines in the chart. Both on every screen size, no menu. The graph leads the card: the dials stay about a third of its height on desktop and well under it on phones (user feedback, 2026-12-20). On touch screens a tap or a sideways drag on the graph shows that day's total and gain in the graph's own label (`chart-touch.tsx`); a mouse keeps hover. In the Android app (`mobile/src/pace.tsx`; user request, 2026-12-23) the two dials are small buttons, about 64dp tall, showing only the daily pace, the finish day and "7 days" or "28 days". A tap opens a window with the full dial, days to go, gains, days logged, both paces side by side and what is left to 500K. Keep the page itself to those main facts. The graph has its own card, "Your road", so its control never reads as the meters' (user decision, 2026-12-23). The control is a slim slanted plate on the title line (`mobile/src/range-switch.tsx`): 7D, 30D, All; it starts on All. A white plate slides to the choice, a strip of blue shift lights fills and goes out, and the graph drops like revs and kicks back up. No sound: a steering wheel with a passing car, and a gear lever with an engine sound, were tried and rejected the same day (too big, bad sound). With animations off on the phone, the graph just changes. The 7 and 30 day graphs zoom in, so their scale does not start at 0.
- **Deadline** (`src/components/progress/target-date-card.tsx`): last on Analytics (user decision, 2026-12-20). The day is a page of a tear-off calendar that opens the calendar, beside a big "N days left" (the app's drawing, 2026-12-26). Under it two lanes race to a chequered line: the pace the day needs and your 7-day pace. The faster one stands at the line; your lane says how far short or how many days early. The needed lane is coral, yours is blue.
- **One deadline:** the Target card on Share carries the same date button as Analytics. Both use `useTarget` (`src/components/progress/use-target.ts`), so there is one saved date and a change on either page shows on the other (user request, 2026-12-20).
- **Result messages:** beside the control that caused them, never at the top of a long page.

## Android: wide and short windows

One hook, `useLayout()` in `mobile/src/ui.tsx`, names the window's shape: a phone held upright is the plain page; `short` is a phone on its side, `tall` a tablet upright, `wide` a tablet on its side. `rail` is true for the last three.

- **Logging is a screen, not a popup** on Android (user request, 2026-12-25): it slides in from the side with a back arrow at the top left, no X. The arrow does what the phone's back button does: one step back, then out, and an open workout is kept.
- **The app's top bar scrolls away** on Android (user request, 2026-12-25), as on the website: each tab draws it as its first row (`PageBar`, `mobile/src/ui.tsx`). Black stays behind the clock, so a page never runs under it. The account pages keep their back arrow in place.
- **Rail:** the header and tab bar give way to an 84dp rail on the left: switch product, Log, the tabs, your account. Log never floats over a number there, and a phone on its side keeps its height.
- **Columns:** `Cols` puts groups side by side by width, never with `flex: 1` (after a rotation Android keeps the old height as the new width). `stack` keeps them under each other, for a tablet upright.
- **Drawn objects grow, text doesn't:** the circuit, the share card and the start page wheel are sized from the shape. A card is never stretched into an empty box.
- **Windows:** centred and at most 560dp on a tablet; a panel down the right edge on a phone's side.
- **Buttons** stay at most 440dp wide and sit with what they act on, not in a bar across the screen.
- Rotating must never lose a running hold, a typed number or an open window's data.

### Pictures instead of sentences (Android app, user request, 2026-12-24)

Nothing on screen explains itself in a sentence. The shared pieces live in `mobile/src/visual.tsx`:

- **`Facts`** (website: `src/components/shell/facts.tsx`): one icon and one or two words per thing. A white tick means it stays, a red cross means it is erased (only in windows that erase), a grey cross means others don't see it.
- **`Empty`**: an empty page or list is a picture, a few words and the button that moves on.
- **`Tag`**: a small icon with a word or two ("Offline", "On this phone", "Only you see this").
- **Tutorial**: each step is its demo, a title and a small map of the app with the place to tap lit up.
- The full sentence always goes in `say`, for screen readers. Words stay where a mistake would hurt: "This can't be undone", what a wrong number should be, and that the AI and the targets are estimates, not medical advice. Numbers keep their labels.
- **Share card plates** carry the card's icon over its name, with a small lock while locked. Days still needed are boxes that fill up (`DayBoxes`).
- **500K around** is two open rows (meter, days, date), never two small boxes side by side.

## Buttons never pile up (app and website)

A window with two choices puts them side by side with `Pair` (`mobile/src/ui.tsx`), the one that does something last; never one on top of the other (user rule, 2026-12-24). On the website that is a two-column grid. **Sign out** is a button of its own on Profile and asks first; Delete account sits well below it in a `--danger` box (`src/components/shell/sign-out-dialog.tsx`, `delete-account-dialog.tsx`, shared with Fit).
