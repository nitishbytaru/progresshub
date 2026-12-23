# progresshub for Android

React Native app for the X tracker and fit. It imports pure logic from the website (`../src/lib`), so both use the same rules.

```bash
npm install
npm start            # Metro
npm run android      # debug build on a connected phone
npm test && npm run lint && npx tsc --noEmit
```

- `src/screens/`: `x*.tsx`, `analytics.tsx`, `leaderboard.tsx` and `profile.tsx` are X; `fit-*.tsx`, `food.tsx`, `coach.tsx` and `me.tsx` are Fit. `src/theme.tsx`: their two palettes, never mixed.
- `src/data.ts`: loading, with the last good result kept for offline.
- `src/rail.tsx`: header, tabs and Log in one strip on the left, for tablets and phones on their side. `useLayout()` in `src/ui.tsx` says which shape the window has.
- `src/workout.ts`: the workout in progress, kept on the phone and sent after each exercise. `src/rep-plate.tsx` draws a set as a plate.
- `src/week-plan.ts`: fits the saved week plan around what was really done, for Home and Coach.
- `src/auth.tsx`: Google sign-in inside the app. A build signed with a key that has no Android OAuth client in Google Cloud can't sign in (`RELEASE.md`).
- `SAMPLE_DATA=1` fills a build with made-up data for store screenshots.
- Releasing: `RELEASE.md`.
- After adding or changing a file in `src/specs/`, delete `android/app/.cxx` before building. The old native setup is reused otherwise, and the module is silently missing.
