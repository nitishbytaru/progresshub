import { OpenLogButton } from "@/components/fit/log-launcher";
import { Plus } from "lucide-react";
import { Barbell } from "./barbell";

/** Nothing logged yet: an empty bar and one way forward. */
export function EmptyHome() {
  return (
    <section aria-label="Get started" className="card-in mx-auto flex w-full max-w-2xl flex-col items-center gap-6 py-10 text-center md:py-16">
      <div className="w-full">
        <Barbell days={[]} unit="kg" animate={false} />
      </div>
      <div className="flex flex-col items-center gap-2">
        <h1 className="font-display text-5xl leading-[0.9] font-bold uppercase sm:text-6xl">The bar <span className="text-ink-subtle">is empty</span></h1>
        <p className="max-w-[34ch] text-ink-variant">Log a weigh-in and your gym days to start loading it.</p>
      </div>
      <OpenLogButton
        className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-pressed"
      >
        <Plus className="size-4" aria-hidden /> Log today
      </OpenLogButton>
    </section>
  );
}
