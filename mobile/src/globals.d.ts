// The shared log-sheet code names these two. uuid.ts supplies crypto; the localStorage helpers are never called here.
declare const crypto: { randomUUID: () => string };
declare const localStorage: { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };
