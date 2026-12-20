import Link from "next/link";
import { StartLink } from "@/components/shell/home-link";
import { statusAction } from "@/components/shell/status-screen";
import { PublicHeader } from "./public-header";

/** /u/<handle> for a handle that isn't on progresshub, or whose profile is private: an empty place on the grid. */
export default function CreatorNotFound() {
  return (
    <div className="min-h-dvh">
      <PublicHeader />
      <main className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-12 sm:px-6 sm:py-20">
        <div aria-hidden className="flex h-36 max-w-sm items-center justify-center border-y-2 border-r-2 border-dashed border-foreground/50 sm:h-48 sm:max-w-md">
          <span className="font-race text-8xl leading-none font-extrabold sm:text-9xl">404</span>
        </div>
        <div>
          <h1 className="max-w-[14ch] font-race text-5xl leading-[0.9] font-extrabold text-balance uppercase sm:text-7xl sm:leading-[0.88]">No creator by that name</h1>
          <p className="mt-4 max-w-[44ch] text-sm text-pretty text-muted-foreground">
            This creator isn&apos;t on progresshub yet, or their profile is private. Check the @handle in the link.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StartLink className={statusAction.primary} />
          <Link href="/leaderboard" className={statusAction.secondary}>
            Browse creators
          </Link>
        </div>
      </main>
    </div>
  );
}
