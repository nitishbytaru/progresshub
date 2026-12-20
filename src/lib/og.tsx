/**
 * Shared pieces for every 1200×630 share image X shows under a progresshub link: size, cache
 * header and fonts. The card itself is components/share/rich-card.tsx. Server-only (reads font files).
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const OG_SIZE = { width: 1200, height: 630 };

export const OG_CACHE = "public, max-age=300, s-maxage=300, stale-while-revalidate=86400";

const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));

const FONTS = [
  ["Saira", 500, "saira-500.ttf"],
  ["Saira", 700, "saira-700.ttf"],
  ["Saira Semi Condensed", 500, "saira-semi-condensed-500.ttf"],
  ["Saira Semi Condensed", 600, "saira-semi-condensed-600.ttf"],
  ["Saira Condensed", 800, "saira-condensed-800.ttf"],
] as const;

/** Race Day's faces, as ImageResponse expects them. */
export const ogFonts = () => Promise.all(FONTS.map(async ([name, weight, file]) => ({ name, weight, style: "normal" as const, data: await font(file) })));
