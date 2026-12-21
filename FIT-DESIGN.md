---
name: Bumper Plates
description: progresshub fit (fit.progresshub.space). Body weight, gym days and muscle groups, read as a loaded barbell on a gym-floor black.
scope: fit.progresshub.space only (src/app/(fit), src/components/fit, src/lib/fit-units.ts). Its own document and stylesheet; never mixes with Race Day.
colors:
  # Pure black ground and panels; panel-high is for drawn objects only
  rubber: '#000000'
  panel: '#000000'
  panel-high: '#1c1c1c'
  track: '#2e2e2e'
  hover: '#f4f4f20f'
  outline: '#f4f4f229'
  outline-variant: '#f4f4f21f'
  steel: '#9aa3ad'
  # Chalk family (~40%): ink, and the action colour
  chalk: '#f4f4f2'
  chalk-variant: '#f4f4f2b8'
  chalk-subtle: '#f4f4f285'
  chalk-soft: '#f4f4f21a'
  primary: '#f4f4f2'
  on-primary: '#000000'
  primary-hover: '#ffffff'
  primary-pressed: '#d9d9d5'
  focus-ring: '#f4f4f2'
  # IWF bumper plates (~10%): data only, one per muscle group
  plate-chest: '#d7262e'
  plate-back: '#1e5bc6'
  plate-legs: '#f2c230'
  plate-shoulders: '#2f8f4e'
  plate-biceps: '#f2711c'
  plate-triceps: '#8b4fd8'
  plate-abs: '#f06ba8'
  plate-arms: '#22c1c9'
  plate-ink-light: '#ffffff'
  plate-ink-dark: '#141414'
typography:
  display-hero:
    fontFamily: Barlow Condensed, Archivo, sans-serif
    fontSize: 5.5rem
    fontWeight: 700
    lineHeight: 0.85
    letterSpacing: -0.02em
    fontFeature: '"tnum"'
  display-hero-wide:
    fontFamily: Barlow Condensed, Archivo, sans-serif
    fontSize: 6rem
    fontWeight: 700
    lineHeight: 0.85
    letterSpacing: -0.02em
    fontFeature: '"tnum"'
  display-input:
    fontFamily: Barlow Condensed, Archivo, sans-serif
    fontSize: 3.75rem
    fontWeight: 700
    lineHeight: 1
    letterSpacing: -0.01em
    fontFeature: '"tnum"'
  headline-stamp:
    fontFamily: Barlow Condensed, Archivo, sans-serif
    fontSize: 3rem
    fontWeight: 700
    lineHeight: 0.9
    letterSpacing: -0.01em
  headline-stamp-wide:
    fontFamily: Barlow Condensed, Archivo, sans-serif
    fontSize: 3.75rem
    fontWeight: 700
    lineHeight: 0.9
    letterSpacing: -0.01em
  title-stamp:
    fontFamily: Barlow Condensed, Archivo, sans-serif
    fontSize: 2.25rem
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -0.01em
  numeral-lg:
    fontFamily: Barlow Condensed, Archivo, sans-serif
    fontSize: 1.875rem
    fontWeight: 700
    lineHeight: 1
    fontFeature: '"tnum"'
  numeral-md:
    fontFamily: Barlow Condensed, Archivo, sans-serif
    fontSize: 1.5rem
    fontWeight: 700
    lineHeight: 2rem
    fontFeature: '"tnum"'
  numeral-sm:
    fontFamily: Barlow Condensed, Archivo, sans-serif
    fontSize: 1.25rem
    fontWeight: 700
    lineHeight: 1.75rem
    fontFeature: '"tnum"'
  body:
    fontFamily: Archivo, system-ui, sans-serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5rem
  body-sm:
    fontFamily: Archivo, system-ui, sans-serif
    fontSize: 0.875rem
    fontWeight: 600
    lineHeight: 1.25rem
  label-rim:
    fontFamily: Archivo, system-ui, sans-serif
    fontSize: 0.75rem
    fontWeight: 700
    lineHeight: 1rem
    letterSpacing: 0.14em
  caption:
    fontFamily: Archivo, system-ui, sans-serif
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1rem
  micro:
    fontFamily: Archivo, system-ui, sans-serif
    fontSize: 0.6875rem
    fontWeight: 700
    lineHeight: 1rem
rounded:
  plate-sm: 2px
  plate: 3px
  sm: 4px
  md: 6px
  lg: 8px
  xl: 12px
  2xl: 16px
  full: 9999px
spacing:
  hairline-gap: 3px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  header: 64px
  container: 640px
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
    typography: '{typography.body}'
    rounded: '{rounded.full}'
    padding: 0 24px
    height: 48px
  button-primary-hover:
    backgroundColor: '{colors.primary-hover}'
    textColor: '{colors.on-primary}'
  button-primary-pressed:
    backgroundColor: '{colors.primary-pressed}'
    textColor: '{colors.on-primary}'
  button-submit:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
    rounded: '{rounded.full}'
    height: 56px
    width: 100%
  button-outline:
    backgroundColor: transparent
    textColor: '{colors.chalk-variant}'
    typography: '{typography.body-sm}'
    rounded: '{rounded.full}'
    padding: 0 24px
    height: 48px
  button-outline-hover:
    backgroundColor: '{colors.hover}'
    textColor: '{colors.chalk}'
  chip:
    backgroundColor: transparent
    textColor: '{colors.chalk-variant}'
    typography: '{typography.body-sm}'
    rounded: '{rounded.full}'
    padding: 0 16px
    height: 40px
  chip-active:
    backgroundColor: '{colors.chalk-soft}'
    textColor: '{colors.chalk}'
  chip-due:
    backgroundColor: '{colors.chalk-soft}'
    textColor: '{colors.chalk}'
    typography: '{typography.micro}'
    rounded: '{rounded.full}'
    padding: 2px 8px
  nav-tabs:
    backgroundColor: transparent
    rounded: '{rounded.full}'
    padding: 4px
  nav-tab:
    textColor: '{colors.chalk-variant}'
    typography: '{typography.body-sm}'
    rounded: '{rounded.full}'
    padding: 0 14px
    height: 36px
  nav-tab-active:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
  card:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.chalk}'
    rounded: '{rounded.2xl}'
    padding: 16px
  popover:
    backgroundColor: '{colors.panel-high}'
    textColor: '{colors.chalk}'
    rounded: '{rounded.lg}'
    padding: 12px
  input-weight:
    backgroundColor: '{colors.rubber}'
    textColor: '{colors.chalk}'
    typography: '{typography.display-input}'
    rounded: '{rounded.2xl}'
    padding: 0 20px
    height: 80px
  muscle-toggle:
    backgroundColor: transparent
    textColor: '{colors.chalk-variant}'
    typography: '{typography.body-sm}'
    rounded: '{rounded.xl}'
    padding: 0 10px
    height: 48px
  plate-tile:
    typography: '{typography.numeral-md}'
    rounded: '{rounded.full}'
    size: 48px
  unit-toggle-active:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
    typography: '{typography.micro}'
    rounded: '{rounded.full}'
    height: 28px
---

# Design System: Bumper Plates

## Overview

**Creative North Star: "The Loaded Bar"**

Training is load. The fit app is a gym floor at night: pure black, a steel barbell across the top of Home, and coloured bumper plates sliding onto its sleeves, one plate per gym day, coloured by the muscle trained. Body weight is stamped beneath it in big condensed numerals, the way a plate is stamped with its kilos. It refuses the fitness category's white-card dashboard with a blue line chart.

The composition is one column on phones and up to 1240px wide on desktop, read top to bottom: the week as one wide bar, the 30-day split as plate faces, the weight with its 30-day line, and one quiet row of streaks and totals. Ink is chalk: the only bright neutral, and also the action colour, like chalked hands on a black bar. Colour belongs to the plates, and the plates belong to the data.

This system is a sister to progresshub's Race Day, not a theme of it. It ships its own root layout, its own stylesheet (`src/app/(fit)/fit/fit.css`, which never imports `globals.css`) and its own fonts. Shared shadcn primitives read the same semantic variable names, so they render as Bumper Plates here with no code changes.

**The five rules every page follows** (user decision, 2026-12-21: one theme across the whole app):
1. **Stamped titles.** A page opens with a two-tone uppercase Barlow title, second half in Chalk Subtle ("Load the bar", "Fuel the work", "Coach Dumbo"; Me uses your name). Every section opens with `SectionHead`'s 1.875rem stamped title, with its one number or control on the right.
2. **Open floor.** Sections sit straight on the black, 56px apart (80px from 768px). A section is never boxed. A box holds one thing: something you tap or type in, one day, one meal, or a popup. **Home is the exception** (user decision, 2026-12-21: without borders its blocks looked merged): the week bar, Split, Weight and each streak stat sit in their own card, a 1px `outline` hairline on black, 16px radius, 16px padding (24px from 640px, 20px on the stats), 16px apart (24px from 640px). The page title stays outside the cards.
3. **Everything is on a bar.** Progress is drawn with steel and plates: the week, the weeks in a row, the kilos to go, the macros. No flames, glows, emoji or gradients.
4. **Colour is data.** Plate colours mean a muscle, macro and food colours mean food. Everything else is chalk and steel.
5. **Two typefaces.** Barlow Condensed for titles and numbers, Archivo for everything else. Never a monospace.

**Key Characteristics:**
- Pure black everywhere (user decision, 2026-12-20): page, cards and popups. A hairline separates them, never a grey fill, texture or shadow.
- Chalk is both ink and the single action colour; there is no accent hue.
- Six IWF bumper-plate colours, one per muscle group, used only to encode muscle data.
- Barlow Condensed stamped titles and numerals over Archivo UI.
- The barbell is the signature object; plates load with an overshoot (the clank).

## Colors

A near-monochrome rubber-and-chalk field (~90%) with six saturated plate colours (~10%) that only ever mean a muscle group.

### Primary
- **Chalk** (`chalk` / `primary`): all ink, the filled action pill, the active nav tab, the active unit toggle, the gym-on toggle, selection background and the focus outline. Hover lifts to **Bare White** (`primary-hover`); press settles to **Worn Chalk** (`primary-pressed`). Text on chalk is rubber (`on-primary`).
- **Chalk Dust** (`chalk-soft`): the active chip fill and the "due" tag behind chalk text.

### Tertiary (data: the plates)
- **Chest Red** (`plate-chest`), **Back Blue** (`plate-back`), **Legs Yellow** (`plate-legs`), **Shoulders Green** (`plate-shoulders`), **Biceps Orange** (`plate-biceps`), **Triceps Violet** (`plate-triceps`), **Abs Pink** (`plate-abs`): one per muscle group. **Arms Turquoise** (`plate-arms`) is a full group of its own, saved, counted and shown like the others (user decision, 2026-12-21; it was a biceps + triceps shortcut before). The first four follow the IWF plate set; biceps and triceps were chalk-white and steel, which read as nearly the same pale neutral, so they were changed to orange and violet (user-approved, 2026-11-15). Exposed in code as `PLATE[muscle].fill` in `src/lib/fit-units.ts` and `bg-plate-*` utilities. Each carries a fixed ink: Bare White (`plate-ink-light`) on chest, back and triceps, Rubber (`plate-ink-dark`) on legs, shoulders, biceps, abs and arms; every pairing clears 4.5:1.

### Neutral
- **Gym-Floor Rubber** (`rubber`): page ground and the weight input well; also `themeColor`.
- **Lifted Panel** (`panel`): every card and popup, black like the page with a hairline around it. Loading skeletons are outlines.
- **Panel High** (`panel-high`): the face of drawn plates (fuel plate, kcal ring). Never a page, card or popup.
- **Track** (`track`): unfilled bars, missed tally marks, empty day squares, scrollbar thumb.
- **Hover Wash** (`hover`): hover fill on outline buttons, chips and list rows.
- **Outline** (`outline`) and **Hairline** (`outline-variant`): control borders, and card borders, dividers and gridlines respectively.
- **Bar Steel** (`steel`): the barbell shaft, collars and sleeves, and an untagged gym-day plate.
- **Chalk Variant / Chalk Subtle** (`chalk-variant`, `chalk-subtle`): secondary text and tertiary text (units, dates, tags).

### Exercise colours (data: a single exercise)
Every exercise in `src/lib/fit-exercises.ts` carries its own bright colour (`Exercise.color`, from `exerciseColor(i)`): OKLCH chroma 0.17, hue stepping by the golden angle (137.5°) and lightness cycling 0.82 / 0.72 / 0.9, so exercises of the same muscle group sit far apart and are easy to tell apart (user-approved, 2026-11-15). Text on an exercise colour is always Rubber (`EXERCISE_INK`). Use exercise colours only where one specific exercise is shown (set plates on the Log sleeve, the exercise picker swatch, exercise name chips, set chips). Anything about a muscle group keeps its plate colour.

### Food groups (data: what a food is)
Twelve muted kitchen tints colour the disc behind a food icon, one per food group: grains `#e8c27a`, dals `#d9a05b`, dairy `#efe6d2`, eggs `#f6dc7a`, meat & fish `#e08a6e`, veg `#8fcf7a`, fruit `#f49a8a`, nuts & seeds `#c49a74`, snacks `#e6b58f`, protein `#b9b4f0`, drinks `#8ec8e8`, sweets `#eda3c5` (`--food-*` in fit.css, `bg-food-*`). All take Rubber ink at ≥6.6:1. Food group colours appear only on food icon discs and the group dots in the Add-food filter (user-approved, 2026-11-15).

### Macro colours (data: the fuel plate)
The Food page's fuel plate and its tiles use one colour per measure: calories chalk `#f4f4f2`, protein violet `#b3a6ff`, carbs amber `#ffcf6e`, fiber mint `#7fe0a8` (`--macro-*` in fit.css). The app tracks fiber, not fat: fat is still stored per entry but never shown; the fiber target is 14 g per 1,000 kcal, at least 25 g. Each ring is labelled in its own colour along the curve, and the matching tile repeats the colour as a dot and fill bar. Used nowhere else (user-approved, 2026-11-15).

**Change colours** (user-approved, 2026-11-17): the ▲/▼ beside a weight change is the only coloured mark on Home that isn't a plate. Green toward your goal, coral away from it, blue down and violet up with no goal (`--viz-good`, `--viz-bad`, `--viz-line`, `--viz-violet`, applied in `tri.tsx`). The number beside it stays chalk.

### Food icons
Every built-in food has an icon (`Food.icon` in `src/lib/fit-foods.ts`, drawn by `FoodIcon` in `src/components/fit/food-icon.tsx`): a lucide line icon, or one of the custom Indian staples (roti, rice, dosa, idli, samosa, shaker, bread, paneer) drawn on the same 24px grid with a 2px round stroke, in Rubber ink on its group-coloured disc. Custom and AI foods borrow the icon of the closest built-in (`guessFood`); unknown foods get a steel disc with a fork and knife.

### Named Rules
**The Plates Are Data Rule.** A plate colour appears only where it encodes a muscle group: a plate face, a split tile, a trained-muscle toggle, a muscle chip. Never on chrome, buttons, headings, borders or state. Exercise colours follow the same rule, at the level of one exercise.

**The Chalk Hand Rule.** Chalk is the one action colour. Primary buttons, active tabs, active toggles and focus are chalk on rubber; there is no accent hue to reach for.

**The Separate Gym Rule.** Bumper Plates never mixes with Race Day. Race Day's timing colours never appear in fit, and no fit token is imported into the main app.

## Typography

**Display Font:** Barlow Condensed (with Archivo, sans-serif), weights 500 to 800, via `next/font` as `--font-barlow`
**Body Font:** Archivo (with system-ui, sans-serif), weights 400 to 800, via `next/font` as `--font-archivo`

**Character:** Barlow Condensed is the stamp on the plate: tall, tight, tabular numerals for every weight, count and heading. Archivo is the plain gym-floor signage around it.

### Hierarchy
- **Display Hero** (`display-hero`, `display-hero-wide` from 640px): today's weight on Home, with the unit at 1.75rem to 2.25rem in Chalk Subtle. Also the 404 numeral at the wide size.
- **Display Input** (`display-input`): the typed weight in the log well.
- **Headline Stamp** (`headline-stamp`, `headline-stamp-wide`): uppercase page headlines ("Weigh in. / Load the bar."), with the second line in Chalk Subtle.
- **Title Stamp** (`title-stamp`): uppercase empty-state and 404 titles (2.25rem and 1.875rem).
- **Numerals** (`numeral-lg`, `numeral-md`, `numeral-sm`): stat values and split-tile counts, section counts ("3 / 7 loaded"). The trailing unit or denominator is set smaller in Chalk Subtle.
- **Body** (`body`, `body-sm`): explanatory lines capped at 34ch; buttons, chips, tabs and row labels at 0.875rem semibold.
- **Label Rim** (`label-rim`): uppercase, 0.14em tracking, Chalk Subtle. Field and group labels in forms and popups ("Birth year", "What you have").
- **Caption / Micro** (`caption`, `micro`): stat labels, dates, day initials (M T W T F S S) and week tags.

### Named Rules
**The Stamped Number Rule.** Every weight, count and streak is Barlow Condensed bold with tabular numerals; Archivo never sets a metric value.

**The Section Title Rule.** A section's title is `SectionHead` (`src/components/fit/section-head.tsx`): stamped title left, one headline number or control right. No second heading line. Rim labels name a field or a small group inside a section or popup, never a section.

## Layout

One centred column, max 640px on phones, 920px from 768px and 1240px from 1024px, with 16px side padding (24px from 640px) and 48px bottom padding. The header is 64px: the shared progresshub icon (`BrandMark`, the red point over two chevrons) and wordmark left, Home | Food | Coach tabs centre, Me and the app switch right (a racing tyre for X, a red plate for Fit; same drawing in both apps) (the wordmark hides below 640px).

Home has one hero, two supporting blocks and one quiet row (user request, 2026-12-21: the earlier five equal sections felt clumsy). The page title is the week's count over two lines ("4 days / on the bar", "Load / the bar" at zero); the **week bar** is the hero, and **Dumbo stands on its card**, right of the title (`home-dumbo.tsx`; user request, 2026-12-21, for more character). He says one short line that never wraps, with the gym days left under it: what to train next, what was done today, or a rest day (asleep). Picking a muscle in Split makes him answer for it. His plates take that muscle's colour. **Split** and **Weight** follow, side by side from 1024px. Streaks and totals close the page, 2x2 on phones and four across from 1024px. Show each fact once: never repeat the week or add a list of weigh-ins. Day strips are 7-column grids; the split is 4 columns; the Log muscle step has eight tiles, one per group. In the exercise picker, Arms lists your own arms exercises plus the biceps and triceps ones; a set saves under its exercise's group.

## Elevation & Depth

Flat. There are no box shadows anywhere in the fit app. Page, cards and popups are all pure black, each bordered by a hairline. Plate tiles carry a 4px inset ring of 30% black to read as a moulded rim, not as elevation.

### Named Rules
**The Hairline Rule.** Every surface is black; a hairline sets it apart, never a grey step, shadow or glow.

## Shapes

Two families. Controls are pills: every button, chip, tab group, unit toggle and tag is fully rounded. Containers are soft rectangles: cards and the weight well at 16px, muscle toggles, split tiles and list rows at 12px, day squares at 8px. Plates are the exception and keep near-square corners (3px faces, 2px in stacks and mini bars) because they are moulded rubber seen edge-on. Split tiles are full circles, the plate seen face-on. Base radius is 0.5rem; the scale derives from it.

## Components

### Buttons
- **Shape:** pill (`rounded.full`).
- **Primary:** Chalk fill, Rubber text, bold, 48px tall with 24px padding (`button-primary`); the log form's submit is full width and 56px (`button-submit`) and scales to 98% when pressed. Hover goes to Bare White, press to Worn Chalk.
- **Saving:** the submit keeps its label and shows "Saving…" beside a mini bar where three plate slivers keep sliding on (`plate-loop`).
- **Outline:** transparent with an Outline border, Chalk Variant text; hover adds the Hover Wash and Chalk text (`button-outline`). Used for secondary routes and the back-to-progresshub pill (40px).

### Chips
- **Style:** 40px pill, Outline border, Chalk Variant text (`chip`): the day pickers (Today, Yesterday, Pick date).
- **State:** active is a Chalk border with Chalk Dust fill and Chalk text (`chip-active`). The "due" tag on a split tile is a Chalk Dust micro pill (`chip-due`). Muscle chips in the plate popover take the plate fill and its ink.

### Cards / Containers
- **Corner Style:** 16px.
- **Background:** Lifted Panel; popovers Panel High.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** one Hairline.
- **Internal Padding:** 16px, 20px from 640px; the week list uses 20px/24px with hairline dividers between its parts.

### Inputs / Fields
- **Style:** the weight well is an 80px Rubber field inside the Lifted Panel, 16px radius, Outline border, Display Input numerals, unit in condensed Chalk Subtle on the right with a micro "last 72.4" hint. Spin buttons are removed; the caret is chalk.
- **Focus:** the well's border turns Chalk on focus-within; elsewhere the global focus is a 2px Chalk outline offset 2px.
- **Error / Disabled:** errors are a plain caption line under the submit in Chalk Variant, announced politely. While saving, the well dims to 70% with a 60% Chalk border.

### Android choosers (`mobile/src/fit-choosers.tsx`)
In the Android app, a choice is never a row of small chips. Each kind has its own control, all with 48dp or taller targets, a press dip and a spring overshoot (both removed under reduced motion). Chalk marks the chosen one; plate colours still only mean a muscle.
- **Day:** 64x100 day tiles with a stamped date and the plates trained that day; unlogged days are dashed.
- **Gym or rest:** two 136dp cards with an icon, a stamped title and a plate-shaped radio (steel rim, hub that drops in).
- **Muscles:** plate faces that fill and turn when picked, loading a mirrored barbell above them. One muscle at a time uses the same plates in a row.
- **Exercise:** bundled photo cards; the picked one moves between its start and end frames.
- **Numbers:** a stepper well with a stamped number, minus and plus (hold to run). The number can be typed.
- **Meal, goal:** equal icon tiles. **kg/lb, sex:** a sliding chalk block. **Activity:** five rising bars with the hint below. **Gym days:** seven pegs on a steel rail. **Diet:** full-width rows with plate radios.

### Crossing to Fit (`mobile/src/crossing.tsx`, Android only)
A steel bar shoots across, full-height slabs in the six plate colours slam on from both ends (heaviest at the collar), the screen clanks as a rubber `FIT` plate stamps down, then the plates slide off, with real gym plates going on and a heavy drop (`mobile/store/sounds/make.py`; muted on silent and vibrate). Like the app chooser, this is the plate set as a brand moment, not data. About a second; skipped when the phone removes animations.

### Navigation
- **Log plate** (`src/components/fit/log-launcher.tsx`): logging is neither a tab nor a page. A round bumper plate floats in the bottom right corner of every page, above the phone tabs (user decision, 2026-12-20, as in the X app). Chalk with a plus and "Log" until today is logged, then black with a steel rim, a tick and "Logged". It opens the **log window**: full screen on phones, centred from md up, one day in four steps with Dumbo. It lives in the address (`?log=today` or `?log=YYYY-MM-DD`), so Back closes it; `/log` redirects there. Pages keep enough bottom padding to scroll clear of the plate.
- **Style:** a pill-outlined tab group with 4px inset holding Home, Food and Coach (36px tabs, icon plus label, semibold). Active is a filled Chalk pill with Rubber text; inactive is Chalk Variant, Chalk on hover. The same treatment serves the kg | lb radio group at 28px.

### Muscle Toggle and Plate Tile
- **Muscle toggle** (`muscle-toggle`): 48px, 12px radius, Outline border with a small plate-coloured dot; when on, the whole toggle takes the plate fill and ink and the dot flips to the ink.
- **Split plate** (`plate-tile`): a 64px plate-coloured circle (80px from 1024px) holding the 30-day count, a 4px inset rim of 30% black, then the group name and "3d ago", or a chalk "due" pill on the group that has waited longest. Zero is an empty ring in the group colour. Tapping one keeps the days that trained it lit on the week bar and dims the rest; "Show all" clears it.

### Barbell (signature)
A steel bar across the full width: a 10px shaft (6px in the mini bar), an 18% knurled centre, end caps, inner collars, and two sleeves loaded symmetrically, one plate per gym day, collar-outward in day order. Each plate is a vertical stack of one band per muscle trained, in plate colours; a gym day with no muscles tagged is a solid steel plate. Home shows its week as the week bar instead; on the landing page each plate is a button that opens a Panel High popover with the day, its muscle chips and the weight. An empty bar is the empty state and the 404, with the next action set over it. The mini bar (56px plates) sits under the log form and updates live as muscles are picked.

### Weekly Stacks and Tally

### Motion
Colour-free motion is shared from `src/app/motion.css` (`card-in` section entrance staggered by `--card-i`, `chart-reveal`, `chart-grow`, `chart-pop`). Fit's own grammar is plate loading: `plate-load` slides each plate down its sleeve from the outside over 0.7s on `cubic-bezier(0.2, 0.9, 0.25, 1)`, overshoots 6% and settles (the clank), staggered 110ms in load order after a 0.25s delay; it replays on a successful save, alongside an 18ms vibration where supported. All of it is removed under reduced motion.

### Food page
Top to bottom: a **week picker** (a panel with ‹ › week arrows around a date button that opens the calendar, plus a Today chip; below, Mon–Sun as calorie rings that fill toward the target and turn dashed when over, the picked day as a chalk disc that glides between days, today dotted, future days dimmed; swipe the row to change week), the **fuel plate** (a bumper-plate gauge: four labelled rings, calories, protein, carbs and fiber, each in its macro colour and sweeping 300° with its name in the gap; the hub counts kcal left, Dumbo reacts; four matching tiles below), and the **meal timeline** (a steel sleeve with one node per meal; collapsed meals show their foods as overlapping icon discs and a share-of-day bar; rows carry the food icon, swipe left on touch to reveal Delete; a new food drops in with a chalk flash). Add food is a Browse grid of icon tiles with group filter chips and a Recent row; the tapped tile's icon grows into the detail view.

### Sets and Recovery
Sets live in the log window (see **The log window**), not on a screen of their own. **The session bar** (`session-bar.tsx`) is the day's sets as a loaded barbell: each set a bumper plate mirrored on both sleeves, in its exercise colour and as tall as the weight relative to the day's heaviest, bodyweight sets slim; ticking a set slides its plate on from the sleeve end with an overshoot and the bar shakes once. Exercise photos are from the public-domain free-exercise-db (`public/fit/exercises`, 360px WebP, two frames each); own exercises fall back to their muscle's plate colour. **Recovery** is a button beside "Log sets" (always shown) that opens a dialog for bedtime and wake-up time; it shows the hours live on a 6 pm → noon timeline and saves sleep only.

### Coach
The Coach page is Dumbo in his coach outfit (`outfit="coach"`: chalk cap with brim, whistle on a cord) with a speech line that follows the week, then two sections. **Training week** (`coach-week.tsx`): Mon–Sun cards (7 across, 3 a row on phones, 2 a row under 360px), muscle plates and names per day, Sunday always "Day off". "Generate this week's training" asks the AI (fallback: rule-based) for the open days using the profile's gym days; logged days win (a logged gym day shows what you trained, the old plan struck through when swapped), and when logs differ from the plan the button becomes a pulsing "Update the schedule" that re-plans only the remaining days with completed ones locked. **Meal prep** (`coach-meals.tsx`): eaten vs target for calories and protein, per-meal chips (logged ✓ / to plan), an ingredient chip input saved for the day, "Generate meal prep" for the meals not yet logged (only listed ingredients plus pantry basics), warnings beside a sore Dumbo when ingredients can't reach the targets, and dish cards with quantities, macros, steps and "Log this meal". Logic: `fit-coach-plan.ts`, `fit-coach-meals.ts`, AI prompts `fit-coach-ai.ts`; data in `coach_week_plans` and `coach_meal_preps`. **Talk to Dumbo** (`coach-chat.tsx`, under the hero): a chat that knows the current week and meal prep; Dumbo answers in his own bubbles (mini Dumbo in the reply's mood, chalk bubbles for you) and any change comes back as a preview card (old struck through, new with plate dots or kcal/protein deltas) with Apply / Discard, then Undo. Nothing changes until Apply; done days, Sunday and eaten meals can't be edited; vague requests get a question back. Thread kept per day in `coach_chats`; logic in `fit-coach-chat.ts`.

### Me page
Top to bottom: **your plate** (`lifter-plate.tsx`: photo in the hub, name and handle moulded into the rim, a ring in the plate colours of the muscles trained in the last 30 days; beside it now → target as a bar with one plate per kilo or pound to go, at most 24), the **Buy the developer a coffee panel** (`coffee-card.tsx`: yellow `--coffee` `#ffdd00` with black type and a dumbbell made of two takeaway cups; used nowhere else in Fit; user request, 2026-12-20; website only), then the settings (three plates on one bar as tabs, the chalk plate slides to the open one) beside **Daily targets** (macros as plates on a bar in the macro colours), then Account and Danger zone. Before the profile exists, setup comes ahead of the coffee.

### Dumbo (mascot) and the log window

- **Dumbo the dumbbell** (`src/components/fit/dumbo.tsx`) is the app's one character: a steel capsule handle (the body, with the face) between two bumper-plate "arms". Inline SVG driven by `motion`, as a single state machine with one `mood` prop: idle, curious, thinking, happy, proud, flex, sad, sore, sleepy, shocked. Plates swing around their own centres; the body bobs, droops or bounces; he blinks every ~4 s.
- **Plate-tint rule:** Dumbo's plates take the colour of the muscle being talked about (the same IWF plate colours), steel otherwise. His face and effects stay in chalk/rubber; no other hues (tears, sweat, sparkles and blush are chalk).
- **Mood follows the goal**, never the raw direction: weight moving toward the goal (from the profile, else the flow's `fit_goal` cookie, else Maintain shown selected) is happy/flex; away is sad with an encouraging line; ±0.1 kg is flat; >2 kg is shocked ("double-check that?"). Logic and copy live in `src/lib/fit-mascot.ts`.
- **The log window** (`log-flow.tsx` the window and its date bar, `log-day.tsx` the day, `log-steps.tsx` the steps, `exercise-picker.tsx`; data rules in `src/lib/fit-sheet.ts`, saving in `log/sheet-actions.ts`): one day in four steps with Dumbo reacting to each answer (user decision, 2026-12-21, after trying a single sheet without him). The date bar is always on today unless it is changed. **Gym**: Gym or Rest as two big plates; picking one moves on by itself, and Rest leaves only the first two steps. **Weight**: the scale. A big number that can be typed, already filled in from the last weigh-in, over a ruler that rolls under a fixed needle on a spring (drag, buttons or arrow keys); "Weigh in" counts the number from last time to now, drops the change pill in and Dumbo gives his verdict, with chalk when it is toward the goal. **Muscles**: outline plates that fill and turn when ticked, then **Repeat** rows for the latest workout with those muscles, which jump straight to the sets. **Sets**: each exercise is a small table, Last · weight · reps · Done, divided by hairlines, never boxed. Rows arrive filled in from last time and unticked; typing in one ticks it, the tick is a plate in the exercise's colour, and "Tick all" covers a workout done as planned. Only ticked sets are saved, and the footer says how many are not. The step plates along the top can be tapped in any order, and a saved gym day opens on its sets. Dumbo is large above the questions and small beside the sets. Unsaved work stays on the device as a draft per day, so closing never asks. Removals can be undone for a few seconds.
- **Week bar** (`week-bar.tsx`): a full-width steel bar with a place for each day. A gym day is a tall plate, banded by muscle with each name stamped down its band in the plate's ink and a darker moulded rim (solid steel stamped "Gym" when untagged; names on a three-muscle plate only from 1024px); a rest day is a steel moon; today, until logged, is a dashed chalk plate with a plus; a missed day is a small dashed plus; days to come are bare bar. The weight sits under each day. Tapping a day opens it in the log window.
- **Streak row** (`streak-card.tsx`): four small stats, each a label, a number and a 32px visual: gym weeks in a row (chalk plates on a sleeve, dashed while this week has no gym day), gym days this month, gym days this year by month, days logged in a row.
- **Weight** (`weight-trend.tsx`): one big number over a steel line of the last 30 days, no grid or fill. Sliding along the line changes the number to that day's; the pencil, or a click on the line, opens that day. Under it: this week, 30 days, and what is left to the goal weight.
- **Drop-in alerts** (muscle trained yesterday, twice/three times this week) show as one line with a plate-colour dot under the muscle plates; Dumbo winces (sore).
- **Motion:** muscle plates turn once when ticked, set plates slide onto the session bar, and the week's bar loads with `plate-load` after saving. `MotionConfig reducedMotion="user"` turns movement off when motion is reduced.

## Do's and Don'ts

### Do:
- **Do** encode every muscle group with its plate colour and its fixed ink from `PLATE` in `src/lib/fit-units.ts`; add new data views by reusing PlateFace rather than inventing a swatch.
- **Do** use Chalk for every action and active state: filled Chalk pill with Rubber text for primary, Outline pill for secondary.
- **Do** set every metric in Barlow Condensed bold with tabular numerals, the unit or denominator smaller in Chalk Subtle.
- **Do** title every section with `SectionHead`: stamped title left, the headline number or control right.
- **Do** separate surfaces with a hairline on black. Never bring the dark grey ground or the floor speckle back.
- **Do** keep the barbell as the empty state and let plates clank on after a save; respect reduced motion.

### Don't:
- **Don't** use a plate colour for chrome, buttons, headings, borders, focus or status.
- **Don't** use any Race Day token in fit, and don't import `globals.css` into the fit tree.
- **Don't** add box shadows or glows; the system is flat.
- **Don't** set a weight or count in Archivo, or a page headline in anything but uppercase Barlow Condensed.
- **Don't** stack a second small label above a rim-label title.
- **Do** colour only the ▲/▼ of a change, never its number (user-approved, 2026-11-17): toward your goal green `--viz-good`, away coral `--viz-bad`, no goal (or kcal) blue down / violet up, no change steel. One helper for all of fit: `Tri` / `toneColor` in `src/components/fit/tri.tsx` (weight block, week rack, weigh-in ladder, log flow, trend stats, coach chat deltas; protein up = good).
