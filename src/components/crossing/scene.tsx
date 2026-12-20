import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type App = "x" | "fit";

/** The bumper-plate colours, heaviest first, the way a bar is loaded. */
const PLATES = ["#d7262e", "#1e5bc6", "#f2c230", "#2f8f4e", "#f2711c", "#8b4fd8"];
/** Saira Condensed and Barlow as outlines, so neither site has to load the other's font. */
const WORD = {
  x: { width: 278.6, d: "M25.9 81.4Q32.3 81.4 34.9 80.7Q37.5 79.9 38.4 77.4Q39.4 74.9 39.4 68.6Q39.4 62.4 38.4 59.7Q37.5 57.1 34.9 56.3Q32.3 55.5 25.9 55.5Q16.7 55.5 7.1 56.5V0H58.4V19.9H28.2V36.8Q31.8 35.9 38.7 35.9Q52.3 35.9 57.5 43.5Q62.6 51.2 62.6 66.4Q62.6 79.5 60.1 86.9Q57.6 94.3 51 97.7Q44.5 101.2 32.1 101.2Q26.5 101.2 19.3 100.4Q12.1 99.6 6.5 98.4V80.4Q18.5 81.4 25.9 81.4ZM71.7 50Q71.7 27.3 73.3 17.4Q74.9 7.6 81 3.2Q87.2 -1.2 101.5 -1.2Q115.8 -1.2 122 3.2Q128.2 7.6 129.8 17.4Q131.4 27.3 131.4 50Q131.4 72.7 129.8 82.6Q128.2 92.4 122 96.8Q115.8 101.2 101.5 101.2Q87.2 101.2 81 96.8Q74.9 92.4 73.3 82.6Q71.7 72.7 71.7 50ZM108.6 50Q108.6 33 108.2 27.3Q107.8 21.5 106.5 20.1Q105.2 18.6 101.5 18.6Q97.7 18.6 96.4 20.1Q95.2 21.5 94.8 27.3Q94.5 33 94.5 50Q94.5 67 94.8 72.7Q95.2 78.5 96.4 79.9Q97.7 81.4 101.5 81.4Q105.2 81.4 106.5 79.9Q107.8 78.5 108.2 72.7Q108.6 67 108.6 50ZM141.3 50Q141.3 27.3 142.9 17.4Q144.5 7.6 150.7 3.2Q156.8 -1.2 171.1 -1.2Q185.5 -1.2 191.6 3.2Q197.8 7.6 199.4 17.4Q201 27.3 201 50Q201 72.7 199.4 82.6Q197.8 92.4 191.6 96.8Q185.5 101.2 171.1 101.2Q156.8 101.2 150.7 96.8Q144.5 92.4 142.9 82.6Q141.3 72.7 141.3 50ZM178.2 50Q178.2 33 177.8 27.3Q177.5 21.5 176.2 20.1Q174.9 18.6 171.1 18.6Q167.3 18.6 166.1 20.1Q164.8 21.5 164.5 27.3Q164.1 33 164.1 50Q164.1 67 164.5 72.7Q164.8 78.5 166.1 79.9Q167.3 81.4 171.1 81.4Q174.9 81.4 176.2 79.9Q177.5 78.5 177.8 72.7Q178.2 67 178.2 50ZM253.2 100 239.4 59.4H235.9V100H212.6V0H235.9V39.1H239.4L253.6 0H277.8L257.7 47.8L278.1 100Z" },
  fit: { width: 159.9, d: "M56.9 17.3H27.1Q26.4 17.3 26.4 18V40.6Q26.4 41.3 27.1 41.3H44.1Q44.9 41.3 45.4 41.8Q45.9 42.3 45.9 43V56.9Q45.9 57.6 45.4 58.1Q44.9 58.6 44.1 58.6H27.1Q26.4 58.6 26.4 59.3V98.3Q26.4 99 25.9 99.5Q25.4 100 24.7 100H8Q7.3 100 6.8 99.5Q6.3 99 6.3 98.3V1.7Q6.3 1 6.8 0.5Q7.3 0 8 0H56.9Q57.6 0 58.1 0.5Q58.6 1 58.6 1.7V15.6Q58.6 16.3 58.1 16.8Q57.6 17.3 56.9 17.3ZM66.4 98.3V1.7Q66.4 1 66.9 0.5Q67.4 0 68.1 0H84.9Q85.6 0 86.1 0.5Q86.6 1 86.6 1.7V98.3Q86.6 99 86.1 99.5Q85.6 100 84.9 100H68.1Q67.4 100 66.9 99.5Q66.4 99 66.4 98.3ZM156.4 1.7V15.6Q156.4 16.3 155.9 16.8Q155.4 17.3 154.7 17.3H136.9Q136.1 17.3 136.1 18V98.3Q136.1 99 135.6 99.5Q135.1 100 134.4 100H117.7Q117 100 116.5 99.5Q116 99 116 98.3V18Q116 17.3 115.3 17.3H98.1Q97.4 17.3 96.9 16.8Q96.4 16.3 96.4 15.6V1.7Q96.4 1 96.9 0.5Q97.4 0 98.1 0H154.7Q155.4 0 155.9 0.5Q156.4 1 156.4 1.7Z" },
};
const at = (i: number, color?: string) => ({ "--i": i, "--c": color }) as CSSProperties;

/** What covers the screen on the way to an app. Motion lives in crossing.css. */
export function Scene({ to, className }: { to: App; className: string }) {
  if (to === "x") {
    return (
      <div aria-hidden className={cn("cross cross-x", className)}>
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className="cross-column" style={at(i)} />
        ))}
        <span className="cross-mark">
          <svg viewBox={`0 0 ${WORD.x.width} 100`} width="232" fill="#fff">
            <path d={WORD.x.d} />
          </svg>
          <span className="cross-line" />
        </span>
      </div>
    );
  }
  return (
    <div aria-hidden className={cn("cross cross-fit", className)}>
      <span className="cross-bar" />
      {PLATES.flatMap((color, i) => [
        <span key={`l${i}`} data-left className="cross-slab" style={at(i, color)} />,
        <span key={`r${i}`} className="cross-slab" style={at(i, color)} />,
      ])}
      <svg viewBox="0 0 100 100" className="cross-disc">
        <circle cx="50" cy="50" r="50" fill="#141414" />
        <circle cx="50" cy="50" r="46" fill="none" stroke="#9aa3ad" strokeWidth="3" />
        <circle cx="50" cy="50" r="38" fill="none" stroke="#2c2c2c" strokeWidth="2" />
        <path d="M48 7h4v8h-4zM48 85h4v8h-4z" fill="#f4f4f2" />
        <path d={WORD.fit.d} transform={`translate(${50 - (WORD.fit.width * 0.32) / 2} 34) scale(0.32)`} fill="#f4f4f2" />
      </svg>
    </div>
  );
}
