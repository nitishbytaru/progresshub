import { PLAY_URL } from "@/lib/store";

/** "Google Play" in either product's own button shape. Until the app is out (src/lib/store.ts) it says so and isn't a link. */
export function PlayLink({ className, inner = "inline-flex items-center gap-2" }: { className: string; inner?: string }) {
  const words = (
    <span className={inner}>
      <svg viewBox="0 0 24 24" className="size-4 max-[359px]:hidden" fill="currentColor" aria-hidden>
        <path d="M5 3.2v17.6a1 1 0 0 0 1.5.86l15-8.8a1 1 0 0 0 0-1.72l-15-8.8A1 1 0 0 0 5 3.2Z" />
      </svg>
      Google Play
      {!PLAY_URL && <span className="text-sm font-medium">soon</span>}
    </span>
  );
  return PLAY_URL ? (
    <a href={PLAY_URL} target="_blank" rel="noopener" className={className}>
      {words}
    </a>
  ) : (
    <span className={`${className} pointer-events-none`}>{words}</span>
  );
}
