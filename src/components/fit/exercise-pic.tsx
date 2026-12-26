import { Dumbbell } from "lucide-react";
import type { Exercise } from "@/lib/fit-exercises";
import { PLATE } from "@/lib/fit-units";

/**
 * An exercise's photo (public-domain free-exercise-db). `move` loops the start and end frames so it
 * shows the movement; otherwise just the start frame. Own exercises without a photo get their muscle's
 * plate colour with a dumbbell.
 */
export function ExercisePic({ ex, move = false, className = "", round = false, sizes }: { ex: Exercise; move?: boolean; className?: string; round?: boolean; /** How wide it is shown, when that is large: the browser then takes the sharp 750 px photo. */ sizes?: string }) {
  const shape = round ? "rounded-full" : "rounded-xl";
  if (!ex.image) {
    return (
      <span className={`relative grid shrink-0 place-items-center overflow-hidden ${shape} ${className}`} style={{ background: PLATE[ex.muscle].fill, color: PLATE[ex.muscle].ink }} aria-hidden>
        <Dumbbell className="size-1/2" />
      </span>
    );
  }
  const photo = (frame: 0 | 1) => ({
    src: `${ex.image}-${frame}.webp`,
    ...(sizes && { sizes, srcSet: `${ex.image}-${frame}.webp 360w, ${ex.image!.replace("/fit/exercises/", "/fit/photos/")}-${frame}.webp 750w` }),
  });
  return (
    <span className={`relative block shrink-0 overflow-hidden bg-white ${shape} ${className}`} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static frames; next/image adds nothing here */}
      <img {...photo(0)} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
      {move && (
        // eslint-disable-next-line @next/next/no-img-element
        <img {...photo(1)} alt="" loading="lazy" decoding="async" className="ex-move absolute inset-0 size-full object-cover" />
      )}
    </span>
  );
}
