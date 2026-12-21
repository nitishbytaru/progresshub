import Link from "next/link";
import { Suspense } from "react";
import { AppSwitch } from "@/components/crossing/app-switch";
import { getViewer } from "@/lib/data";
import { FitNav } from "./fit-nav";

/** The X app itself: progresshub.space is the chooser. */
const X_URL = process.env.NEXT_PUBLIC_FIT_URL?.replace("//fit.", "//x.").replace(/\/$/, "") ?? "http://localhost:3000";

/** The lifter's own photo. Without one, the first letter of their name, as on the Me page. */
async function MePhoto() {
  const { profile, user } = await getViewer();
  if (profile.avatar_url)
    // eslint-disable-next-line @next/next/no-img-element -- remote avatar from the auth provider
    return <img src={profile.avatar_url} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />;
  const name = profile.display_name || profile.handle || user.email || "";
  return <span aria-hidden className="font-display text-xl leading-none font-bold uppercase">{name.trim().charAt(0)}</span>;
}

/** The logo, which switches to the X app, which page (tabs, md+), and Me alone on the right. The X header has the same order. */
export function FitHeader() {
  return (
    <header className="flex h-16 items-center justify-between gap-3 lg:grid lg:grid-cols-[1fr_auto_1fr]">
      <AppSwitch on="fit" href={`${X_URL}/`} className="text-base text-ink" wordClassName="font-display text-xl tracking-[0.04em]" />
      <FitNav />
      <Link
        href="/me"
        aria-label="Me: profile and settings"
        className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border border-outline text-ink transition-colors hover:border-ink lg:justify-self-end"
      >
        <Suspense fallback={null}>
          <MePhoto />
        </Suspense>
      </Link>
    </header>
  );
}
