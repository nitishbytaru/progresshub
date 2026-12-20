import Link from "next/link";
import { cn } from "@/lib/utils";

/** The progresshub mark, for X and fit alike: a red point over two climbing chevrons. Same drawing as src/app/icon.svg. */
export function BrandMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 1024 1024" className={className} aria-hidden>
      <rect width="1024" height="1024" rx="228" fill="#141414" />
      <g transform="translate(128 128) scale(32)" fill="none" stroke="#f4f4f2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 20 12 13 19 20" opacity=".45" />
        <path d="M5 15 12 8 19 15" />
        <circle cx="12" cy="3.5" r="1.75" fill="#d7262e" stroke="none" />
      </g>
    </svg>
  );
}

export function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2 rounded-lg sm:gap-2.5" aria-label="progresshub home">
      {/* Smaller on phones so the header stays light. */}
      <BrandMark className="size-6 sm:size-8" />
      <span className="text-[15px] font-bold tracking-[-0.02em] text-foreground sm:text-[17px]">progresshub</span>
    </Link>
  );
}

export function Initials({ name, className = "" }: { name: string; className?: string }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span
      aria-hidden
      className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-background", className)}
    >
      {initials}
    </span>
  );
}

/** Profile photo when the creator has one (Google), otherwise initials. */
export function Avatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  if (!src) return <Initials name={name} className={className} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- remote avatar from the auth provider
    <img
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      className={cn("size-8 shrink-0 rounded-full object-cover", className)}
    />
  );
}
