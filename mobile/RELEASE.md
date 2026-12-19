# Releasing progresshub on Google Play

## Before the first upload

1. **Supabase → Authentication → URL Configuration → Redirect URLs:** add `progresshub://auth`. Google sign-in can't return to the app without it.
2. **Apply** `supabase/migrations/20261219000000_content_reports.sql`. In-app reports fail until it exists.
3. **Deploy the website.** Play checks the privacy URL, and Coach, Telegram linking and the share card use the live site.
4. **Create the mailbox** support@progresshub.space, or change `SUPPORT_EMAIL` in `src/components/shell/legal-page.tsx` and `store/listing.md`.
5. **Back up the upload key:** `~/progresshub-upload-key.jks` and `android/keystore.properties`, somewhere off this computer.

## Build

```bash
cd mobile/android
taskset -c 0-3 ./gradlew :app:bundleRelease --max-workers=3
```

`taskset` matters on a small machine: the native compiler otherwise starts a job per core and can freeze it.

Upload `app/build/outputs/bundle/release/app-release.aab`. Raise `versionCode` in `android/app/build.gradle` for every upload.

## Play Console → App content

| Form | Answer |
|---|---|
| Privacy policy | https://x.progresshub.space/privacy |
| Account deletion URL | https://x.progresshub.space/delete-account |
| App access | Sign-in required. Give a Google test account with sample logs and no 2-step verification |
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

## Tracks

Start with **Internal testing**. A personal developer account created after November 13, 2023 must then run a **Closed test with 12 testers opted in for 14 days in a row** before it can apply for production.

After the first upload, test Google sign-in from the Play-installed build.
