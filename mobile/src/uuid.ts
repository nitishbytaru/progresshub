/** Ids for sets are made on the phone, so saving again after a lost reply can't add a set twice. Unique, not secret. */
export const uuid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : 8 + (r % 4)).toString(16);
  });

// The shared log-sheet code (../../src/lib/fit-sheet.ts) asks for crypto.randomUUID, which this engine may not have.
const g = globalThis as { crypto?: { randomUUID?: () => string } };
g.crypto ??= {};
g.crypto.randomUUID ??= uuid;
