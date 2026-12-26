import type { LucideIcon } from "lucide-react";
import type { Food } from "@/lib/fit-foods";
import { FoodIcon } from "./food-icon";

/** Where the foods sit on the dish, as shares of its size: [x, y, size] each. */
const SPOTS: [number, number, number][][] = [[], [[0.5, 0.5, 0.5]], [[0.32, 0.5, 0.32], [0.68, 0.5, 0.32]], [[0.33, 0.37, 0.32], [0.67, 0.37, 0.32], [0.5, 0.67, 0.32]], [[0.35, 0.35, 0.29], [0.65, 0.35, 0.29], [0.35, 0.65, 0.29], [0.65, 0.65, 0.29]]];

/** A meal as a dinner plate with its foods on it, up to four; the fourth says how many more there are. Nothing eaten: an empty dish. */
export function Dish({ foods, Icon, size }: { foods: (Food | null)[]; Icon: LucideIcon; size: number }) {
  const some = foods.length > 0;
  const extra = foods.length > 4 ? foods.length - 3 : 0;
  return (
    <span aria-hidden className="relative block shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 60 60" className="absolute inset-0 size-full">
        <circle cx="30" cy="30" r="28.5" fill={some ? "var(--panel-high)" : "none"} stroke={some ? "var(--chalk)" : "var(--steel)"} strokeWidth={some ? 2 : 1.5} strokeDasharray={some ? undefined : "4 4"} />
        {some && <circle cx="30" cy="30" r="24.5" fill="none" stroke="var(--steel)" strokeOpacity="0.5" />}
      </svg>
      {some ? (
        SPOTS[Math.min(4, foods.length)].map(([x, y, s], i) => (
          <span key={i} className="absolute grid place-items-center" style={{ left: (x - s / 2) * size, top: (y - s / 2) * size, width: s * size, height: s * size }}>
            {extra && i === 3 ? (
              <span className="font-display leading-none font-bold" style={{ fontSize: s * size * 0.75 }}>
                +{extra}
              </span>
            ) : (
              <FoodIcon food={foods[i]} size={s * size} />
            )}
          </span>
        ))
      ) : (
        <span className="absolute inset-0 grid place-items-center text-ink-variant">
          <Icon style={{ width: size * 0.36, height: size * 0.36 }} />
        </span>
      )}
    </span>
  );
}
