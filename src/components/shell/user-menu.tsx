import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import { signOut } from "@/app/(main)/auth/actions";
import { getViewer, isTelegramConnected } from "@/lib/data";
import { Avatar } from "./brand";
import { ClosingDetails } from "./nav";

/** The creator's photo in the top bar. It opens Profile and Sign out; a dot means Telegram isn't linked yet. */
export async function UserMenu() {
  const { profile, user } = await getViewer();
  const name = profile.display_name || profile.handle || user.email || "You";

  const connected = await isTelegramConnected();
  return (
    <ClosingDetails className="relative">
      <summary data-tour="/profile" className="relative cursor-pointer list-none rounded-full after:absolute after:-inset-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden" aria-label={connected ? "Account menu" : "Account menu, Telegram not connected"}>
        <span className="relative block">
          <Avatar name={name} src={profile.avatar_url} />
          {!connected && <span aria-hidden className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-background bg-primary" />}
        </span>
      </summary>
      <div className="absolute top-full right-0 z-50 mt-2 w-56 rounded-xl border border-border bg-background p-2 shadow-[0_16px_40px_#000000cc]">
        <p className="truncate px-2 pt-1 text-sm font-semibold">{name}</p>
        {profile.handle && <p className="truncate px-2 font-mono text-xs text-subtle">@{profile.handle}</p>}
        <div className="mt-2 border-t border-hairline pt-2">
          <Link
            href="/profile"
            className="flex h-11 w-full items-center gap-2 rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
          >
            <UserRound className="size-4" />
            <span className="flex-1">Profile</span>
            {!connected && <span className="size-2 rounded-full bg-primary"><span className="sr-only">Telegram not connected</span></span>}
          </Link>
          <form action={signOut}>
            <button className="flex h-11 w-full items-center gap-2 rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:bg-hover hover:text-foreground">
              <LogOut className="size-4" /> Sign out
            </button>
          </form>
        </div>
      </div>
    </ClosingDetails>
  );
}
