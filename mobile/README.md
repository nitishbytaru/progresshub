# progresshub for Android

React Native app for the X tracker and fit. It imports pure logic from the website (`../src/lib`), so both use the same rules.

```bash
npm install
npm start            # Metro
npm run android      # debug build on a connected phone
npm test && npm run lint && npx tsc --noEmit
```

- `src/screens/x.tsx`, `src/screens/fit.tsx`: the two products. `src/theme.tsx`: their two palettes, never mixed.
- `src/data.ts`: loading, with the last good result kept for offline.
- `SAMPLE_DATA=1` fills a build with made-up data for store screenshots.
- Releasing: `RELEASE.md`.
