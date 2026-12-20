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
- **White `#ffffff`** is type and the action colour: primary buttons (black text), the selected option, focus, the covered road, progress fills, the main chart line. The comparison beside it is white at 45–60%.
- **`#2b2b2b`** is track only: road still to cover, empty bars.

### Timing colours: daily gains only

| Colour | Token | Means |
|---|---|---|
| Purple `#bd72ff` | `lap-best` | The best day ever |
| Green `#2fd06b` | `lap-faster` | Up on the log before |
| Yellow `#ffd23c` | `lap-slower` | Not up on the log before |

The rule is `laps()` in `src/lib/progress.ts`, shared by website and app. Never use them for buttons, totals or decoration. Show the Best / Faster / Slower key where they appear, and say the word in the accessible label.

### Exceptions, all user-approved

- Delete account: `--danger` `#dc2626`, irreversible actions only.
- Momentum card: ▲ green (`--trend-up`), ▼ red (`--trend-down`).
- Leaderboard places 1–3: gold, silver, bronze as a faint row tint and a solid badge.
- Share cards: one colour per card (see Components). These colours appear nowhere else.
- Landing page (`/welcome`): the road to 500K in three sectors, yellow to 250K, green to 375K, purple to 500K (see Components). The user asked for colour there on 2026-12-20. Buttons stay white, and the app's own screens keep the rule above.
- First-run tutorial: magenta `--tour-highlight`, in `src/components/tour/` only.

## Typography

- **Saira** for words.
- **Saira Semi Condensed** (`font-mono`) for numbers on the website, tabular.
- **Saira Condensed 800** (`font-race`) for the few biggest numbers; the Android app uses it for every number.

## Shape & Elevation

- 6px default radius, larger on big cards, full only on avatars and small tags. No coloured shadows or glows.

## Signatures

- **The circuit** (`src/lib/circuit.ts`; `Circuit` on web and Android): one closed lap is 500K. White road is covered, grey is left, the dot is today, the chequered line is the finish. One per screen, always beside the real number. On the landing page the covered road is painted in its sectors.
- **The kerb:** a solid strip along the foot of a day in its timing colour.
- **The chequered flag:** the crossing into X, the finish line closing the bar on the share card, and the finish on the landing page. Nowhere else.

## Components

- **Buttons** (`src/components/ui/button.tsx`): primary is a white fill with black text; outline is transparent with a hairline border. Page actions are 40px tall. Focus is a white border and ring. `--danger` only on irreversible actions.
- **Inputs** (`src/components/ui/input.tsx`): hairline border, 16px text on phones, white border on focus.
- **Panels:** solid black, hairline border, 12px radius. Never nested.
- **App switch** (`mobile/src/product.tsx`, Android only): `X | Fit` segments in a hairline frame, 48dp touch targets. It sits top left on main screens, and top right where a back arrow has the left. The active segment is white in X; fit uses its own chalk (`FIT-DESIGN.md`).
- **Crossing to X** (`mobile/src/crossing.tsx`, Android only): a chequered flag ripples up the screen in seven strips, black follows with `500K` and its filling line, then the flag leaves off the top, to the sound of a car going past (`mobile/store/sounds/make.py`; muted on silent and vibrate). About a second; skipped when the phone removes animations.
- **Share cards** (`src/components/share/rich-card.tsx`): one bright number, then everything else at 55–75% white: a visual, one row of stats, a footer with the racers. No boxes inside the card and no number twice. The hero and its visual share one colour per card (`src/lib/rich-card.ts`): progress blue `#4aa3ff`, target coral `#ff6f61`, streak orange `#ff9f1c`, rank teal `#2ed3c6`, milestone gold `#ffc83d`, and gain its timing colour. On the Share page the Share buttons are outlines; the white button is Post on X in the dialog. Post text lives in `src/lib/hooks.ts`.
- **Icon:** one for everything: a red point over two chalk chevrons on a `#141414` tile (fit's original mark), drawn in `src/components/shell/brand.tsx` and `src/app/icon.svg`, used by X, fit, the chooser and the Android app. Its colours belong to the mark only, never to X screens (user decision, 2026-12-20).
- **Daily gains** (`src/components/progress/daily-gains.tsx`): one week of bars in their timing colours, the exact gain and an arrow (crown on the best day) above each. The weeks beside it compare totals and pick the week shown. Never a small calendar grid: its numbers can't be read on a phone.
- **Landing page** (`src/app/(main)/welcome/page.tsx`): the three sectors live in `src/components/landing/sectors.ts` and colour the circuit, the scroll line, its stops, the rank check and one phrase per heading. The examples are the real components (Daily gains, all six share cards) fed with made-up numbers and labelled as sample data. The finish is a chequered line over one solid purple band with `500K` in black: the only filled colour area on the site. Screenshots are `public/landing/raceday-*.png`, taken from the app with sample data; give them a new name when they change, because X and the image cache keep old ones.
- **Phone tab bar** (`src/components/shell/nav.tsx`): four equal tabs, the open one in white. No raised button.
- **Result messages:** beside the control that caused them, never at the top of a long page.
