import { Check, X, type LucideIcon } from "lucide-react";

export type Fact = { Icon: LucideIcon; label: string; /** Stays (tick) or is erased (red cross). */ state?: "keep" | "gone" };

/** A sentence as pictures: one icon and one or two words each. `say` is the whole meaning, for screen readers. Works in both apps' colours. */
export function Facts({ items, say }: { items: Fact[]; say: string }) {
  return (
    <div className="py-1.5">
      <p className="sr-only">{say}</p>
      <ul aria-hidden className="flex items-start">
        {items.map(({ Icon, label, state }) => (
          <li key={label} className="flex min-w-0 flex-1 flex-col items-center gap-2.5 px-1 text-center">
            <span className="relative">
              <Icon className={`size-7 ${state === "gone" ? "text-foreground/45" : "text-foreground"}`} />
              {state && (
                <span className={`absolute -right-2.5 -bottom-1.5 grid size-[1.125rem] place-items-center rounded-full border-2 border-background ${state === "gone" ? "bg-danger text-white" : "bg-primary text-primary-foreground"}`}>
                  {state === "gone" ? <X className="size-2.5" strokeWidth={4} /> : <Check className="size-2.5" strokeWidth={4} />}
                </span>
              )}
            </span>
            <span className={`w-full text-[0.8125rem] leading-tight wrap-anywhere ${state === "gone" ? "text-muted-foreground" : "text-foreground"}`}>{label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
