// Draws the X link cards for fit.progresshub.space and progresshub.space, from the start page's own wheel:
//   npx tsx scripts/link-card/make.ts
// and the Google Play banner (1024x500). X keeps old pictures: give a changed one a new name here and in src/lib/link-card.ts. Bottom left stays empty: X puts its label there.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { HUB_SEAM, PLATES, TYRE, type HubShape } from "../../src/lib/hub-wheel";

const font = (name: string, file: string) => `@font-face{font-family:${name};src:url("file://${encodeURI(resolve(file))}")}`;
const draw = (art: HubShape[]) => art.map((s) => `<path d="${s.d}" fill="${s.fill ?? "none"}" stroke="${s.stroke ?? "none"}" stroke-width="${s.w ?? 0}"/>`).join("");
const lean = Math.tan((HUB_SEAM * Math.PI) / 180) * 210;
const half = (id: string, side: number, art: HubShape[]) => `<clipPath id="${id}"><path d="M${side * 210} -210L${lean + side * 5} -210L${-lean + side * 5} 210L${side * 210} 210Z"/></clipPath><g clip-path="url(#${id})">${draw(art)}</g>`;
const mark = `<svg width="52" height="52" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="228" fill="#141414"/><g transform="translate(128 128) scale(32)" fill="none" stroke="#f4f4f2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20 12 13 19 20" opacity=".45"/><path d="M5 15 12 8 19 15"/><circle cx="12" cy="3.5" r="1.75" fill="#d7262e" stroke="none"/></g></svg>`;
const page = (wheel: string, words: string) => `<!doctype html><meta charset="utf-8"><style>
${font("Race", "assets/fonts/saira-condensed-800.ttf")}${font("Saira", "assets/fonts/saira-700.ttf")}${font("Barlow", "mobile/android/app/src/main/assets/fonts/Barlow-Bold.ttf")}${font("Archivo", "mobile/android/app/src/main/assets/fonts/Archivo-Bold.ttf")}
*{margin:0}body{width:1200px;height:630px;background:#000;color:#f4f4f2;position:relative;overflow:hidden}svg,div{position:absolute}span svg{position:static}
.t{text-transform:uppercase;line-height:.84;letter-spacing:-.01em;white-space:nowrap}.b{display:flex;align-items:center;gap:14px;font-size:32px}</style>
<svg width="1200" height="630" style="left:0;top:0">${wheel}</svg>${words}`;

const cards = {
  "fit-og": page(
    `<rect x="600" y="306" width="600" height="18" fill="#9aa3ad"/><g transform="translate(880 315) scale(2.05)">${draw(PLATES)}</g>`,
    `<div class="b" style="left:56px;top:44px;font-family:Archivo"><span>${mark}</span>progresshub <span style="font:40px Barlow;margin-left:-4px">FIT</span></div>
<div class="t" style="left:52px;top:124px;font:164px/.84 Barlow">Beat<br>last<br>time.</div>`,
  ),
  "hub-og": page(
    `<g transform="translate(600 330) scale(1.32)">${half("a", -1, TYRE)}${half("b", 1, PLATES)}</g>`,
    `<div class="b" style="left:56px;top:40px;font-family:Saira;color:#fff"><span>${mark}</span>progresshub</div>
<div class="t" style="left:52px;top:226px;font:118px/.88 Race;color:#fff">Grow<br>on X.</div><div class="t" style="left:912px;top:226px;font:126px/.88 Barlow">Get<br>fit.</div>`,
  ),
};
/** Google Play's banner: the start page's wheel alone, since Play lays its own button and name around it. */
const banner = page(`<g transform="translate(512 250) scale(1.12)">${half("a", -1, TYRE)}${half("b", 1, PLATES)}</g>`, `<div class="t" style="left:62px;top:162px;font:100px/.88 Race;color:#fff">Grow<br>on X.</div><div class="t" style="left:800px;top:162px;font:106px/.88 Barlow">Get<br>fit.</div>`);
const dir = mkdtempSync(join(tmpdir(), "link-card-"));
const shoot = (name: string, html: string, size: string, to: string) => {
  const file = join(dir, `${name}.html`);
  writeFileSync(file, html);
  execFileSync("google-chrome", ["--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", `--window-size=${size}`, `--screenshot=${resolve(to)}`, `file://${file}`], { stdio: "ignore" });
};
for (const [name, html] of Object.entries(cards)) shoot(name, html, "1200,630", `public/landing/${name}.png`);
shoot("banner", banner, "1024,500", "mobile/store/feature-1024x500.png");
