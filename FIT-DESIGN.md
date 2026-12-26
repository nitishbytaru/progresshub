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

The composition is one column on phones and up to 1240px wide on desktop, read top to bottom: the week as a loaded barbell, the muscles of the last 30 days as plate faces, the weight with its 30-day line, and the gym streak as a chain. Ink is chalk: the only bright neutral, and also the action colour, like chalked hands on a black bar. Colour belongs to the plates, and the plates belong to the data.

This system is a sister to progresshub's Race Day, not a theme of it. It ships its own root layout, its own stylesheet (`src/app/(fit)/fit/fit.css`, which never imports `globals.css`) and its own fonts. Shared shadcn primitives read the same semantic variable names, so they render as Bumper Plates here with no code changes.

**The five rules every page follows** (user decision, 2026-12-21: one theme across the whole app):
1. **Stamped titles.** A page opens with a two-tone uppercase Barlow title, second half in Chalk Subtle ("Load the bar", "Fuel the work"; Me uses your name). Coach's title is today's session ("Legs today", "Rest today", "Plan your week"). Every section opens with `SectionHead`'s 1.875rem stamped title, with its one number or control on the right.
2. **Open floor.** Sections sit straight on the black, 56px apart (80px from 768px). A section is never boxed. A box holds one thing: something you tap or type in, one day, one meal, or a popup. **Blocks on Home, Food, Coach and Me are the exception** (user decision, 2026-12-21: without borders they looked merged): each sits in its own card, a 1px `outline` hairline on black, 16px radius, 16px padding (24px from 640px, 20px on the stats), 16px apart (24px from 640px). The page title stays outside the cards.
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
Every exercise in `src/lib/fit-exercises.ts` is a shade of its muscle's plate colour (`Exercise.color`, from `exerciseColor(muscle, i)`; user request, 2026-12-24, replacing a different bright hue per exercise, which clashed with the muscle colours). Three shades per hue, so two exercises for one muscle still differ. `#141414` ink reads on every shade.

### Food groups (data: what a food is)
Twelve muted kitchen tints colour the disc behind a food icon, one per food group: grains `#e8c27a`, dals `#d9a05b`, dairy `#efe6d2`, eggs `#f6dc7a`, meat & fish `#e08a6e`, veg `#8fcf7a`, fruit `#f49a8a`, nuts & seeds `#c49a74`, snacks `#e6b58f`, protein `#b9b4f0`, drinks `#8ec8e8`, sweets `#eda3c5` (`--food-*` in fit.css, `bg-food-*`). All take Rubber ink at ≥6.6:1. Food group colours appear only on food icon discs and the group dots in the Add-food filter (user-approved, 2026-11-15).

### Macro colours (data: the fuel plate)
The Food page's fuel plate and its tiles use one colour per measure: calories chalk `#f4f4f2`, protein violet `#b3a6ff`, carbs amber `#ffcf6e`, fiber mint `#7fe0a8` (`--macro-*` in fit.css). The app tracks fiber, not fat: fat is still stored per entry but never shown; the fiber target is 14 g per 1,000 kcal, at least 25 g. Each ring is labelled in its own colour along the curve, and the matching tile repeats the colour as a dot and fill bar. Used nowhere else (user-approved, 2026-11-15).

**Change colours** (user-approved, 2026-11-17): the ▲/▼ beside a weight change is the only coloured mark on Home that isn't a plate. Green toward your goal, coral away from it, blue down and violet up with no goal (`--viz-good`, `--viz-bad`, `--viz-line`, `--viz-violet`, applied in `tri.tsx`). The number beside it stays chalk.

### Food icons
Every built-in food has an icon (`Food.icon` in `src/lib/fit-foods.ts`, drawn by `FoodIcon` in `src/components/fit/food-icon.tsx`): a lucide line icon, or one of the custom Indian staples (roti, rice, dosa, idli, samosa, shaker, bread, paneer) drawn on the same 24px grid with a 2px round stroke, in Rubber ink on its group-coloured disc. Custom and AI foods borrow the icon of the closest built-in (`guessFood`); unknown foods get a steel disc with a fork and knife.

### Named Rules
**The Plates Are Data Rule.** A plate colour appears only where it encodes a muscle group: a plate face, a split tile, a trained-muscle toggle, a muscle chip. Never on chrome, buttons, headings, borders or state. Exercise colours are shades of the same plates and follow the same rule.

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

Home has one hero, two supporting blocks and the streak (user request, 2026-12-21: the earlier five equal sections felt clumsy). The page title is the week's count ("2 of 5 / gym days", "Load / the bar" at zero), with **Train next** in the corner beside it: the plate and name of Coach's next session, or of the group that has rested longest. The answer comes from `src/lib/fit-next.ts` for the website and the app, on Home and Coach. The **week barbell** is the hero. **Muscles** and **Weight** follow, side by side from 1024px; tapping a muscle lights its days on the bar and the corner says when it was last trained. The **gym streak** closes the page. Show each fact once: never repeat the week or add a list of weigh-ins. Day strips are 7-column grids; Muscles is 4 columns; the Log muscle step has eight tiles, one per group. In the exercise picker, Arms lists your own arms exercises plus the biceps and triceps ones; a set saves under its exercise's group.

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

### Android app (`mobile/src`)
The Fit half of the app copies the website's pages: Home, Food and Coach as tabs, the photo at the top right for Me. No Buy the developer a coffee panel (Play Store rules).
- **Shared parts** (`fit-kit.tsx`): plates, the loaded week barbell, exercise photos and the session bar. The fuel plate is `fuel-plate.tsx`.
- **Log plate** (`log-plate.tsx`): floats bottom right on every tab, 58 wide with a plus and "Log", then 44 with only a tick once today is logged (user request, 2026-12-21), and opens the log as a full screen that slides up, one day at a time (`screens/fit-log.tsx`). What is typed is kept on the phone until it is saved.
- **Targets** are 48dp or taller, with a press dip that is removed under reduced motion.
- **Goal:** icon tiles. **kg/lb, sex:** a sliding chalk block. **Activity:** five rising bars. **Gym days:** seven pegs on a steel rail. **Diet:** rows with plate radios (`fit-choosers.tsx`).

**One second, then tap** (user decision, 2026-12-23): in the Android app every card shows one fact, with one number and one visual; all other detail opens in a window from the thing it belongs to, and nothing is deleted. The shared parts and rules are in `DESIGN.md` (Components). Window titles are uppercase here, like card titles. Where the descriptions of the website's pages in this file differ, these apply to the app:
- **Home:** **This week** (user request, 2026-12-25: the count sits in the card's heading like the other cards, "2 / 5 gym days", not in a page title; the days still to do wait on the bar as thin steel outlines; a tap on a plate, on either side, opens that day's log like the day under the bar, 2026-12-26); **Train next** (Coach's next planned session, so both pages give one answer; without a plan, the group that has waited longest, counting groups that work the same muscles; drawn as one big bumper plate that rolls in from the right, steel hub and all, with when it was last trained stamped around the rim the way a real plate is stamped with its weight; two muscles or more hang down a rack's upright instead, a plate each, with the name big beside it and when it was last trained under that, and the day in the card's heading (`NextRack`; never a "Legs + Shoulders + Abs" line, which the user disliked); user request, 2026-12-25. The 30-day counts stay in the window: as unlabelled plates on the card they confused the user, 2026-12-23); **Weight** (number, 30-day change, and a balance scale's steel beam: the chalk sliding weight moves from 30 days ago to today, that stretch is coloured toward or away from the goal, and the goal is marked under it; user request, 2026-12-25); **Gym streak** (`streak-card.tsx`; user request, 2026-12-23: a steel lifting chain, one link per week; since 2026-12-25 it carries a kettlebell with the streak painted on it (`streak-bell.tsx`): this week's link holds the bell, chalk or dashed until you train, and up to 12 earlier weeks run out from it to the card's edges. Never a barbell: that picture means the week's days). Windows: every muscle as a big bumper plate (`MuscleWall` in `muscle-rack.tsx`; user request, 2026-12-25, after a rack of pegs felt squeezed and wordy): its name stamped along the bottom of the plate, the days since it was trained sit in its hole, said in words once at the bottom; all plates one size, no headings, no counts; the next to train come first, ringed in chalk with NEXT stamped on the plate, then the longest rested; tapping one lights its days on the bar. Keep it spacious, and never repeat a day or a count per muscle), **Weight** as a gym scale's round face (`weight-dial.tsx`; user request, 2026-12-25: the needle points at the weight, the rim is coloured from the first weigh-in to now, the goal is the chalk mark; the pencil opens the last weigh-in; under it three plain numbers in words, "0.6 kg lost this week", "2.8 kg lost in 30 days", "5.2 kg left to your goal", the word lost or gained in the ▲/▼ colours (three plates felt repetitive, a dumbbell holding them was confusing: an object must mean something). No graph: a line, a bar of plates and a rope were all turned down), and **Gym streak** (user request, 2026-12-25): the streak is the window's title, drawn: the number and its chalk tally, a stroke per week, every fifth struck across, this week's faint until you train (`StreakTally`, 25 at most; a small chain was turned down), over a month calendar, nothing else. A gym day is its plate cut by muscle, any other day a dot, today a ring; no dates, counts or graph (all were too much text). Tap a day to open it; its date is in the label for screen readers. The Weight window's numbers are `WordFacts` (`fit-kit.tsx`): a number, the word that says what it is, and when.
- **Say what a number is** (a first-time user's test, 2026-12-23): the week's count on Home always says "gym days"; body weight is always labelled when it sits by lifted weights; a short set offers "Finish 4 reps lighter", never "Drop"; Arms counts biceps and triceps days. The week plan refits itself after a swap or a skipped session (`week-plan.ts`), so Home and Coach never name a session that was just done.
- **No flat bars in the app** (user request, 2026-12-25: "looks boring"): every measure is a drawn object. Macros are four gym shakers filling to their target line (`shaker.tsx`). A meal is a dinner plate with its foods on it, up to four, a dashed empty dish before that (`Dish`). Coach's week window is a bar standing on its end with a plate per day. Me's last 30 days are plates on a rack's pegs (`Peg`). Daily targets load Burn and Eat on two bars, a plate per 100 kcal (`Loaded`), over three plates rimmed in the macro colours. Activity is five kettlebells, each heavier than the last.
- **Food:** the date is the title, over one row of day rings. The plate is the only big card, with kcal left in the hub and one line for protein. Exact macros and the "estimates" note are in the plate's window, foods in their meal's window.

- **Coach:** the week barbell and seven day marks; the session list and replanning are in its window. Ask Coach shows the latest answer only, older ones behind "Earlier today".
- **Me** (redrawn on user request, 2026-12-24; the round name plate and the bar of white plates looked basic): the **lifter card** (`lifter-card.tsx`: your photo in the end of a hex dumbbell, your name stamped large beside it, and a steel rack with one standing plate per muscle trained in 30 days, taller for more days), then the **balance** (`balance.tsx`: now and target as two kettlebells on a beam scale; yours is chalk, the heavier one hangs lower, and the beam comes level at the target; a tap opens Goal), then one list of rows, then Sign out and the red erase box (`account-end.tsx`, see `DESIGN.md`). You, Goal and Habits open their part of the profile with its own Save; muscle counts are in the plate's window. Nothing on it opens an X page: Privacy policy is a row here too. The daily target is the same number as on Food (`loadBurn` in `fit-data.ts`).
- **Log** (`screens/fit-log.tsx`, `fit-log-set.tsx`, storage in `workout.ts`; user request, 2026-12-23): made to be used during the workout, not after it. Gym or rest first; rest saves and closes in one tap. Gym goes to the two bodies you tap (`body-map.tsx`), then the workout page: finished exercises (on a phone one sideways row of round photos, on a tablet a list), and the next one as a big photo (a grid of photos on a tablet). No barbell of sets here: with many sets it was clutter (user, 2026-12-24).
  - **One exercise stays on the screen**, also after the app was closed: the Log plate then shows its photo in a chalk ring with "Set 3" and goes straight back. Photo large until the first set, then small beside the name.
  - **A set is a bumper plate** (`rep-plate.tsx`; user request, 2026-12-23, instead of flat boxes): solid rubber in the exercise colour, one groove in the rim per rep, a steel hub with five bolts and the weight printed on its face. The thumb turns it, with a click per rep; the number in the hub can be typed. A full set is a whole plate, a short one has a bite out of it.
  - **Logged sets are chalk tally marks** (`tally.tsx`; user request, 2026-12-24: a plate per set filled the phone screen): one stroke per set, the fifth struck through, a shorter stroke for a set that fell short, a record in the exercise's colour. Beside them the last set; a tap opens every set as a plate with its numbers, to change or remove. Lists use the same marks, small. Never flat boxes, bars or progress rings for reps.
  - **647 exercises, all with photos**: the 71 everyday ones first (`fit-exercises.ts`), then the long list (`fit-exercises-more.ts`), all from the public-domain free-exercise-db. The website shows them at 360px (`public/fit/exercises`), the app at 850px (`mobile/photos`). Your own exercise borrows the photos of the closest built-in one (`borrowed` in `fit-exercises.ts`), named under them as "Like Push-up"; before 2026-12-24 only of one with the same name.
  - **What you do most comes first** (`mostUsed` in `fit-sheet.ts`): one point per day an exercise was done, worth half after two months. In the list under "Most used", then "More exercises".
  - **A set that falls short** offers "Drop, 2 left": the rest of the same set at about three quarters of the weight. The lighter reps fill the bite without reaching the rim. The parts share a `set_no`.
  - **Reps per set** is one number for every exercise (12 to start), changed from "of 12 reps" or in Me.
  - **0 is a weight** (user request, 2026-12-24): an empty bar or a machine with no plates logs as `0×12`. Only an empty field is asked for. Bodyweight sets still read `BW`.
  - **Bodyweight** exercises ask only for reps; "Add weight" brings the weight in. **Holds** (`timed`: plank, side plank) have the same plate as a timer, filled by the clock: three seconds to get ready, a buzz at the target, and "Add 7 s" for holding longer. The screen stays on meanwhile.
  - **Weight is a badge**, dashed until you weigh in, on every page of the log. It never blocks anything.
  - Every tap is on the phone at once and on the server after each exercise. Without a signal a quiet line says so, and it goes out by itself later.

### Crossing to Fit (`mobile/src/crossing.tsx`, Android only)
A steel bar shoots across, full-height slabs in the six plate colours slam on from both ends (heaviest at the collar), the screen clanks as a rubber `FIT` plate stamps down, then the plates slide off, with real gym plates going on and a heavy drop (`mobile/store/sounds/make.py`; muted on silent and vibrate). Like the app chooser, this is the plate set as a brand moment, not data. About a second; skipped when the phone removes animations.

### Navigation
- **Log plate** (`src/components/fit/log-launcher.tsx`): logging is neither a tab nor a page. A round bumper plate floats in the bottom right corner of every page, above the phone tabs (user decision, 2026-12-20, as in the X app). Chalk with a plus and "Log" until today is logged, then a small (52px) black one with a steel rim and just a tick, as in the Android app; on phones it sits at the right end of the tab bar, so it covers nothing (user request, 2026-12-24). It opens the **log window**: full screen on phones, centred from md up, one day in four steps. It lives in the address (`?log=today` or `?log=YYYY-MM-DD`), so Back closes it; `/log` redirects there. Pages keep enough bottom padding to scroll clear of the plate.
- **Style:** a pill-outlined tab group with 4px inset holding Home, Food and Coach (36px tabs, icon plus label, semibold). Active is a filled Chalk pill with Rubber text; inactive is Chalk Variant, Chalk on hover. The same treatment serves the kg | lb radio group at 28px.

### Muscle Toggle and Plate Tile
- **Muscle toggle** (`muscle-toggle`): 48px, 12px radius, Outline border with a small plate-coloured dot; when on, the whole toggle takes the plate fill and ink and the dot flips to the ink.
- **Split plate** (`plate-tile`): a 64px plate-coloured circle (80px from 1024px) holding the 30-day count, a 4px inset rim of 30% black, then the group name and "3d ago", or a chalk "due" pill on the group that has waited longest. Zero is an empty ring in the group colour. Tapping one keeps the days that trained it lit on the barbell and dims the rest; "Show all" clears it.

### Landing page (signed out, website)
`src/app/(fit)/fit-welcome/page.tsx`, redesigned 2026-12-24. Fit is four plates, and each is one giant bumper plate seen face on (`big-plate.tsx`) hanging from a steel bar that runs off the side of the window: blue Lift, yellow Eat, green Weigh, red Coach. The number is printed either side of the hole, the lettering sits on the rim and turns as you scroll, and two black chips lie on the plate (before and now). Sample numbers say so on the rim. Here, and only here, a plate's colour stands for a part of the app instead of a muscle.
- **Hero:** "Beat last time." beside all four plates on one bar, the same drawing as the start page's wheel (`src/lib/hub-wheel.ts`). They go on one at a time, biggest first.
- **End:** a red band with an empty bar, "Your bar is empty.", and "Load it".
- **Layout:** words and plate swap sides down the page; two columns from 1024px and on anything held sideways (`wide:`). Buttons always sit side by side, two at most.
- Reduced motion: nothing turns or slides.

### Link cards and Google Play
- The picture X shows under a shared link: `scripts/link-card/make.ts` draws Fit's and the start page's, `src/lib/link-card.ts` holds the words. X keeps old pictures, so a changed one needs a new file name.
- The Google Play button (`src/components/shell/play-link.tsx`) says "soon" and is not a link until `PLAY_URL` in `src/lib/store.ts` is filled in.

### Barbell (signature)
A steel bar across the full width: a 10px shaft (6px in the mini bar), an 18% knurled centre, end caps, inner collars, and two sleeves loaded symmetrically, one plate per gym day, collar-outward in day order. Each plate is a vertical stack of one band per muscle trained, in plate colours; a gym day with no muscles tagged is a solid steel plate. Home and Coach use the week barbell instead; on the landing page each plate is a button that opens a Panel High popover with the day, its muscle chips and the weight. An empty bar is the empty state and the 404, with the next action set over it. The mini bar (56px plates) sits under the log form and updates live as muscles are picked.

### Weekly Stacks and Tally

### Motion
Colour-free motion is shared from `src/app/motion.css` (`card-in` section entrance staggered by `--card-i`, `chart-reveal`, `chart-grow`, `chart-pop`). Fit's own grammar is plate loading: `plate-load` slides each plate down its sleeve from the outside over 0.7s on `cubic-bezier(0.2, 0.9, 0.25, 1)`, overshoots 6% and settles (the clank), staggered 110ms in load order after a 0.25s delay; it replays on a successful save, alongside an 18ms vibration where supported. All of it is removed under reduced motion.

### Food page
Top to bottom: a **week picker** (a panel with ‹ › week arrows around a date button that opens the calendar, plus a Today chip; below, Mon–Sun as calorie rings that fill toward the target and turn dashed when over, the picked day as a chalk disc that glides between days, today dotted, future days dimmed; swipe the row to change week), the **fuel plate** (a bumper-plate gauge: four labelled rings, calories, protein, carbs and fiber, each in its macro colour and sweeping 300° with its name in the gap; the hub counts kcal left; one slim row of exact numbers below, each under a rule in its ring's colour), and the **meal timeline** (a steel sleeve with one node per meal; collapsed meals show their foods as overlapping icon discs and a share-of-day bar; rows carry the food icon, swipe left on touch to reveal Delete; a new food drops in with a chalk flash). Add food is a Browse grid of icon tiles with group filter chips and a Recent row; the tapped tile's icon grows into the detail view.

### Sets and Recovery
Sets live in the log window (see **The log window**), not on a screen of their own. **The session bar** (`session-bar.tsx`) is the day's sets as a loaded barbell: each set a bumper plate mirrored on both sleeves, in its exercise colour and as tall as the weight relative to the day's heaviest, bodyweight sets slim; ticking a set slides its plate on from the sleeve end with an overshoot and the bar shakes once. Exercise photos are from the public-domain free-exercise-db (`public/fit/exercises`, 360px WebP, two frames each); own exercises fall back to their muscle's plate colour. **Recovery** is a button beside "Log sets" (always shown) that opens a dialog for bedtime and wake-up time; it shows the hours live on a 6 pm → noon timeline and saves sleep only.

### Coach
The Coach page answers "what do I do now?": the title is today's session, with one line under it. The AI is "Coach", signed with a small steel plate (`PlateDisc`). Keep it calm (user feedback, 2026-12-21: it looked cluttered): three cards only, 24px apart (40px from 640px), with 32px padding. **This week** (`coach-week.tsx`): the week barbell holds the sessions done plus today's as an outline, and every session is named under its day; the filled button shows only when a week needs planning or fixing, otherwise a re-plan icon sits in the title row. Below, side by side from 1024px: **Ask Coach** (`coach-chat.tsx`): one input and up to two suggestions until there is a conversation; changes come as a preview with Apply, Discard and Undo; messages left show only from 5 down. **Meals** (`coach-meals.tsx`): kcal left, one ingredients input, a button once something is typed, then dishes as plain rows (name, kcal, protein, one round log button) that open for ingredients and steps. No hints, pills or macro tables on this page.

### Me page
Top to bottom: **you** (`lifter-card.tsx`: photo in the end of a hex dumbbell, name, and a steel rack with one plate per muscle trained in the last 30 days, taller for more days; the rack opens the count) beside **now and target** (`balance.tsx`: two kettlebells on a balance, yours in chalk; the heavier one hangs lower and the beam comes level at the target; it opens the goal), the **Buy the developer a coffee panel** (`coffee-card.tsx`: yellow `--coffee` `#ffdd00` with black type and a dumbbell made of two takeaway cups; used nowhere else in Fit; user request, 2026-12-20; website only), then the settings (three plates on one bar as tabs, the chalk plate slides to the open one) beside **Daily targets** (macros as plates on a bar in the macro colours), then Telegram and **Sign out**. Well below it, one box edged in `--danger` holds everything that erases: Clear fit logs and Delete account. Both ask first. `--danger` `#dc2626` is for erasing only. Before the profile exists, setup comes ahead of the coffee.

### No mascot

Dumbo the dumbbell was removed from the Android app on 2026-12-23 (he felt low effort and took space) and from the website on 2026-12-24 (user decisions). Never bring a character back. Saved chats still sign Coach's turns with the old word (`COACH` in `src/lib/fit-coach-chat.ts`), because old chats and installed apps read it; it is never shown. In the app, titles are one line ("2 of 5 gym days", "Rest today"); Gym or rest is one power rack that fills the page (`gym-step.tsx`; user request, 2026-12-24: two outlined boxes looked dull): Gym is the bar loaded with this week's gym days in their muscle colours, bending under them, with today's chalk plate sliding on; Rest is the same bar bare in the lower hooks, plates on the floor; muscle alerts are one plain line under "What are you training?"; the AI is "Coach", signed with a steel plate; finishing a workout slams today's plate onto the week's bar.

### The log window

- **The log window** (`log-flow.tsx` the window and its date bar, `log-day.tsx` the day, `log-steps.tsx` the steps, `exercise-picker.tsx`; data rules in `src/lib/fit-sheet.ts`, saving in `log/sheet-actions.ts`): one day in four steps (user decision, 2026-12-21). The date bar is always on today unless it is changed. **Gym**: Gym or Rest as one power rack (`gym-step.tsx`, the app's drawing), two racks side by side in a wide window; picking one moves on by itself, and Rest leaves only the first two steps. **Weight**: the scale. A big number that can be typed, already filled in from the last weigh-in, over a ruler that rolls under a fixed needle on a spring (drag, buttons or arrow keys); "Weigh in" counts the number from last time to now, drops the change pill in, and throws chalk when it is toward the goal (`src/lib/fit-verdict.ts`). **Muscles**: outline plates that fill and turn when ticked, then **Repeat** rows for the latest workout with those muscles, which jump straight to the sets. **Sets**: each exercise is a small table, Set · weight · reps · Done, divided by hairlines, never boxed, with last time above it (`last-time.tsx`) and its ticked sets as chalk tally marks (`tally.tsx`). "Lighter" carries a set on with less weight. Rows arrive filled in from last time and unticked; typing in one ticks it, the tick is a plate in the exercise's colour, and "Tick all" covers a workout done as planned. Only ticked sets are saved, and the footer says how many are not. The step plates along the top can be tapped in any order, and a saved gym day opens on its sets. Unsaved work stays on the device as a draft per day, so closing never asks. The draft remembers which sets the server had (`sent`), so a set deleted on another device never comes back; one that was never saved always stays. Removals can be undone for a few seconds.
- **Week barbell** (`week-barbell.tsx`; user decision, 2026-12-21, instead of one long bar with a place per day): the hero of Home and Coach. A real barbell, one plate per gym day on both sleeves, collar-outward in day order, banded by muscle with the name stamped down each band and a darker moulded rim (solid steel when untagged). Today's planned session is the same plate as an outline; later ones stay in the row of days. Plates get thinner as the week fills and drop their names when they no longer fit. Under it a slim row of the seven days: letter, small mark (plate disc, moon, plus, cross), then the weight on Home or a tick / swap arrows on Coach. Tapping a day opens it in the log window.
- **Say it or paste it** (`say-workout.tsx`, in the app `mobile/src/say-sheet.tsx`; user request, 2026-12-24): a button beside the Sets title. Write, paste or speak a workout; the AI turns the words into sets, and code matches the exercises (`src/lib/fit-say.ts`). The next screen lists what was understood: an exercise that isn't clear asks "Which one?" with the closest names, and any set or exercise can be left out. The sets land ticked on the day, except ones with no weight, and nothing is saved until the day is.
- **Toasts** (`fit-toast.tsx`): a steel plate rolls in with a tick, a minus for something removed or an exclamation mark for an error; a chalk line counts down.
- **Gym streak** (`streak-card.tsx`, the app's card; user request, 2026-12-24, instead of four small stats): a kettlebell with the number of weeks, hanging from a lifting chain with a steel link per week; this week's link holds it, in chalk, or dashed until you train. It opens **Gym days**: a month where every gym day is its plate, cut by muscle (`plate-disc.tsx`), twelve stacks of plates for the year, and days logged in a row. A day opens in the log window.
- **Birth year** (app and website, user request, 2026-12-24): never typed. The field opens a calendar of years only, twelve to a page with ‹ › arrows (`YearPicker` in `mobile/src/calendar.tsx` and `src/app/(fit)/fit/me/year-picker.tsx`); a tap picks and closes it.
- **Weight** (`weight-trend.tsx`): one big number over a steel line of the last 30 days, no grid or fill. Sliding along the line changes the number to that day's; the pencil, or a click on the line, opens that day. Under it: this week, 30 days, and what is left to the goal weight.
- **Drop-in alerts** (muscle trained yesterday, already this week, for the first time, or after two weeks) show as one plain line with a plate-colour dot under the muscle plates, in the same words as the app (`headsUp`).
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

## Android: wide and short windows

One hook, `useLayout()` in `mobile/src/ui.tsx`, names the window's shape: a phone held upright is the plain page; `short` is a phone on its side, `tall` a tablet upright, `wide` a tablet on its side. `rail` is true for the last three.

- **No "Gym or rest?" heading** (Android; user request, 2026-12-25): two big headings read as stacked, and GYM and REST on the rack already ask it.
- **What are you training: two bodies to tap** (`body-map.tsx`, Android; user request, 2026-12-25: eight identical circles were plain and confusing): the front on the left, the back on the right. Each muscle is a third-strength wash of its plate colour, full colour on both once picked. The eight names stand in the empty corners beside the heads and shins, each on a line to its muscle, as on an anatomy chart (a grid of names under the bodies read as squeezed); name and muscle are both the button. Coach's muscles for today have a chalk edge and the word Coach. One quiet line above: "Tap what you train", or a warning about a muscle just picked. Going on without a muscle is a quiet "Pick later" at the foot; the big button shows only as Start, once a muscle is picked.
- **The workout page is one exercise** (`Deck` in `fit-log.tsx`, phone; user request, 2026-12-25: muscles, heading, two cards and a photo grid were clutter): one big photo that moves between the start and the end of the exercise, its muscle's plate colour along the foot (the app has its own 850px set in `mobile/photos`; the website's 360px ones blur at this size), the name and last time's set under it; the next one looks round the edge, swipe to it. Exercises already done are a row of round photos with their tally above it. No headings. The barbell at the foot: Start (Finish workout once there are sets), All, and More, a window with the muscles, repeat, say or paste, rest day and save without sets. Wide windows keep the photo grid.
- **Skip in Train next** (`skips.ts`, app only; user request, 2026-12-26): the Muscles window has "Skip Chest" under the plates, one per muscle that is next. It leaves the suggestions until it is trained again; its plate goes faint at the end with SKIPPED on it, and "Unskip" brings it back. Kept on the phone.
- **Exercise cards** (`Deck`): up to 16 on a phone, only everyday exercises, your own and ones you have done, the most used first; six hid new ones (user report, 2026-12-26). Tablets keep six tiles.
- **Search stays in the picked muscle** (user request, 2026-12-26), in the app and on the website, and opens on the one picked in the tabs. Nothing there offers "Search all muscles"; "Today's" looks everywhere by itself when it has no match.
- **High-pulley overhead rope triceps extension** is the one exercise with drawings instead of photos (no freely licensed photo shows it): same framing, a chalk figure, the triceps and the pulley in the triceps plate's purple.
- **Filter by muscle** (`MuscleTabs` in `fit-log.tsx`; user request, 2026-12-26): with two muscles or more, their names stand in one row above the finished exercises, All first. The picked one is chalk over a thin line in its plate's colour, the rest are muted. Not a capsule under the weight (stacked) and not a plate-sized disc (the user found it ugly). It is a way to look and is never saved.
- **An exercise is one job** (`fit-log.tsx`, phone; user request, 2026-12-26: "a lot of things going on"): the top row is back, the exercise's name and its small moving photo (a tap opens how it goes, last time, the best and the reps per set); the day, the weigh-in and the other exercises are one step back. Under it only the chalk marks (or last time beside today), the plate for reps with REPS stamped on it, the weight, and the barbell. On a tall phone the pieces grow and spread over the whole height, here and on the workout page (square photo), so neither looks empty (user request, 2026-12-26). No "Set 4" heading (the button says it), no weight on the plate (it stands right under it).
- **The weigh-in ruler** (`fit-log-steps.tsx`, Android; user request, 2026-12-26): scroll or flick it with the phone's own scrolling; it stops on a 0.1 mark. The last weigh-in is a dashed mark with its day, and the way from there to now is coloured (`toneColor`). The change stands beside the Weigh in button, never as a capsule on top of it.
- **One top row while logging** (Android; user request, 2026-12-25): back in the left corner, weigh-in in the right corner (only the scale icon in a dashed ring until you weigh in, then the weight; no words), the day with its calendar between them. The Gym or Rest page has the same row (a nameplate on the rack was tried). On a phone a tap on the day opens the calendar; the day's arrows are only on wide windows. One back arrow per page.
- **Logging is a screen, not a popup** on Android (user request, 2026-12-25): it slides in from the side with a back arrow at the top left, no X. The arrow does what the phone's back button does: one step back, then out, and an open workout is kept.
- **The app's top bar scrolls away** on Android (user request, 2026-12-25), as on the website: each tab draws it as its first row (`PageBar`, `mobile/src/ui.tsx`). Black stays behind the clock, so a page never runs under it. The account pages keep their back arrow in place.
- **Rail:** the header and tab bar give way to an 84dp rail on the left: switch product, Log, the tabs, your account. Log never floats over a number there, and a phone on its side keeps its height.
- **Columns:** `Cols` puts groups side by side by width, never with `flex: 1` (after a rotation Android keeps the old height as the new width). `stack` keeps them under each other, for a tablet upright.
- **Drawn objects grow, text doesn't:** the barbell, the fuel plate, the plate you turn and the muscle discs are sized from the shape. A card is never stretched into an empty box.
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
- **Barbell plates** carry muscle names only up to three muscles; with more, the colours and the disc under the day say it. A title with more than two muscles reads "Chest + 4".
- **Settings rows** on Me draw their value: activity as rising bars, goal and diet as icons, gym days as seven pegs.
- **Food on a phone has no floating Log button**: it covered a meal's "+". Home and Coach keep it.

## Last time, set by set (app and website)

Picking an exercise shows the set to beat above the dial (`mobile/src/last-time.tsx`; redrawn on user request, 2026-12-26, two rows of numbers were confusing): a thick bar per set of last time in the exercise's colour (thin chalk marks were small and plain, same day), faint until it is done, with a dashed chalk line across them at last time's level; the current one has a chalk edge and fills as the dial turns, past the line once it is better, and one line under them says "Beat 11.5 kg 15 reps". Weight and reps stand apart, each with its word (`SetWords`), never "11.5×15" (user request, 2026-12-26). Each set is a solid block (`Block`): the weight stands on it, the reps under it, and a tap on it opens that set (no list window in between). A set finished with less weight is a step, its pieces side by side, each as wide as its share of the reps and as high as its weight; never four lines of numbers under each other (user request, 2026-12-26). An exercise with no earlier session has the same blocks, their height the weight against the heaviest set. Sets still to come are only bars; last time's date is a tap away. The website still has last time in muted ink over today, one column per set. A green arrow marks a set that beat the same set last time (`versus` in `src/lib/fit-sheet.ts`), a muted one a set that fell short; the same shows nothing. Each set starts from the same set last time (`nextFrom`), and a drop from the lighter weight already in use. On the website (`src/components/fit/last-time.tsx`) a tap on a column goes to that set in the table. There all the sets are on screen, so changing one weight moves the untouched sets after it to match.

## Buttons never pile up (app and website)

Two or three buttons on top of each other are not allowed (user rule, 2026-12-24). A workout screen has one barbell at the bottom (`mobile/src/load-bar.tsx`): the main action is the bar, the others are the plates on its ends, each with an icon and one word (Rest, All, Next, Type). A window with two choices puts them side by side with `Pair` (`mobile/src/ui.tsx`), the one that does something last. X windows use `Pair` too, never the barbell. The website's log window uses the same barbell (`src/components/fit/load-bar.tsx`): Back on the left end, Add or Save on the right.
