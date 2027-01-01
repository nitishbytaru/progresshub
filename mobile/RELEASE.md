# Releasing progresshub on Google Play

**Status on 2027-01-01: 1.0.0 (2) is out to the internal testers, and the closed test is in Google's review.** Left: 12 testers for 14 days and the BillDesk merchant check.

## Done

- [x] Website live with `/privacy`, `/delete-account` and the `/api/mobile` routes
- [x] `content_reports` table created in the production database
- [x] Package name set to `space.progresshub.app` (permanent after the first Play upload)
- [x] Android OAuth client for the upload key, and Google sign-in inside the app tested on a phone
- [x] Every save the app makes tested against the live backend with a throwaway account

## 1. Before publishing

- [x] Make the planned app changes
  - [x] The website's "progresshub X / FIT" switch at the top left of every main screen; the app opens on the last one used
  - [x] Fixed a crash when Android recreates the app (text size change, or closed in the background)
  - [x] Animated crossing between X and Fit (`src/crossing.tsx`)
  - [x] Fit choosers redesigned as gym kit: plates, loaded bar, photo cards, steppers (`src/fit-choosers.tsx`)
  - [x] Save messages beside their button, large text, sideways phones
  - [x] Bring over the website's December 2026 changes:
    - [x] Fit: pure black, logging in four steps with the moving scale, Repeat, the set table, Abs and Arms, no weight trend card on Home, the new Me page
    - [x] X: daily progress as a window from a button, the analytics, leaderboard and profile redesigns, the tutorial, the new progress share card
    - [x] Check links to the X site: its main address is the landing page now, and the app is at `/analytics`
- [x] Merge the `android-app` branch into `main`. That deploys the website. Last merged 2026-12-23, with the new chooser page.
- [x] App round of 2026-12-25: Fit cards and windows redrawn, logging as a screen, tap-the-body muscle picker, one exercise at a time, sharp moving photos, the app reopens on the half used last
- [x] App round of 2026-12-26: scrolling weigh-in scale, set blocks, muscle filter and search, Skip in Train next, new exercises, no scrollbars, sign out in the sample app
- [ ] Not checked yet: the 2026-12-25 and 2026-12-26 screens on a tablet, in pounds, and without a weight goal
- [x] App round of 2026-12-23: live workout logging, calmer screens, streak chain, gym days calendar, plain labels, no mascot, tablet and sideways layouts
- [x] Upload key backed up off the laptop (2027-01-01). Never commit it here
- [x] Mailbox support@progresshub.space set up in Resend (2027-01-01). Mail to the domain arrives (tested with reviewer@ the same day)
- [x] `progresshub://auth` removed from Supabase → Authentication → Redirect URLs (2027-01-01)
- [x] Check on a phone. Offline on 2026-12-24 with airplane mode: a set logged with no signal survives a restart and is sent once back online. TalkBack was checked on the tablet the same day.
- [x] Read the privacy page and the answers under "Play Console → App content", and update both if the changes collect new data
- [x] Banner redrawn to match the start screen (`store/feature-1024x500.png`)
- [x] Screenshots retaken on 2027-01-01 with sample data: eight for phones in `store/screenshots/` (9:16), eight for tablets in `store/screenshots/tablet/` (16:9, the same eight for 7-inch and 10-inch). To retake: install the debug build with `./gradlew :app:installDebug -Psample` (`space.progresshub.app.dev`, beside the real app; without `-Psample` it replaces the real app), serve it with `SAMPLE_DATA=1 npx react-native start`, and make them 9:16 or 16:9, the only shapes Play takes.
- [x] `.aab` built on 2027-01-01: version 1.0.0 (2). Build again, with a higher `versionCode`, whenever anything under `mobile/` or `src/lib` changes

## 2. Publishing

- [x] Play Console app created: `progresshub: 500K & fit`, Free, with the export as the one thing for sale (user decision, 2027-01-01). Once published, a free app can't become a paid download
- [x] One-time product `data_export`, "Export data", $1.99, active since 2027-01-01. Add yourself under License testing to try it without paying. Sales outside India wait for the BillDesk check.
- [x] Internal testing: 1.0.0 (2) released on 2027-01-01 to the 8-person list. The next upload needs `versionCode` 3
- [x] Google Cloud (project `progresshub-514018`): Android clients added on 2027-01-01 for all three Play signing keys: "progresshub Play classical", "progresshub Play post-quantum" and "progresshub Play previous key". Google says changes can take from five minutes to a few hours
- [x] Google sign-in works (confirmed by the user, 2027-01-01)
- [x] Reviewer login created, sample data loaded, saved under Sign-in details (2027-01-01). Run `store/reviewer-data.sql` again before a review so the days end yesterday
- [x] Store listing saved: texts, icon, banner, phone and tablet screenshots. Icon and banner are labelled as made with AI. All App content forms are saved (2027-01-01)
- [x] Closed test (Alpha) submitted for review on 2027-01-01: 1.0.0 (2), all countries, the 8-person list, with the store listing and App content. Reviewer email sign-in tested first
- [ ] If the Play account is personal and was created after November 13, 2023: closed test with 12 testers opted in for 14 days in a row, then apply for production

The first Android client uses the upload key's SHA-1: `52:92:5E:BB:E3:19:8C:29:F7:E3:D8:7E:60:63:2B:FB:5C:ED:71:E3`. Leave the web client alone; the website and Supabase use it.

## Decided

- No Buy Me a Coffee link in the app: Play restricts links to outside payments. It is on the website only.
- Left on the website for version 1: meal prep, applying the coach's plan edits, making custom exercises and foods, WhatsApp.

## Build

```bash
cd mobile/android
taskset -c 0-3 ./gradlew :app:bundleRelease --max-workers=3
```

`taskset` matters on a small machine: the native compiler otherwise starts a job per core and can freeze it.

Upload `app/build/outputs/bundle/release/app-release.aab`. Raise `versionCode` in `android/app/build.gradle` for every upload after the first.

## Play Console → App content

| Form | Answer |
|---|---|
| Privacy policy | https://x.progresshub.space/privacy |
| Account deletion URL | https://x.progresshub.space/delete-account |
| App access | Sign-in required. `reviewer@progresshub.space`, through "Sign in with email" on the first screen |
| Ads | None |
| Target audience | 13 and over |
| Health apps | Fitness: activity, nutrition and weight tracking. Not a medical device |
| Content rating | Users interact and share content: yes (leaderboard names). Location sharing: no |
| AI-generated content | Yes: text chat with the coach. Each reply has an in-app report button |

**Data safety.** All encrypted in transit; users can request deletion; nothing sold.

| Data | Collected | Why | Optional |
|---|---|---|---|
| Name, email, user ID, profile photo | Yes | Account, app functionality | No |
| Health and fitness info (weight, height, sex, training, food) | Yes | App functionality | Yes |
| Other in-app messages (coach chat) | Yes | App functionality | Yes |
| Other user content (handle, impression totals, reports) | Yes | App functionality | No |

Groq, Supabase and Vercel process this for the app, so it isn't "sharing" in Play's sense. The leaderboard shows the handle, name, photo and totals publicly.
