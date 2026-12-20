import type { Metadata } from "next";
import Link from "next/link";
import { HomeLink } from "@/components/shell/home-link";
import { StatusScreen, statusAction } from "@/components/shell/status-screen";

export const metadata: Metadata = { title: "Page not found" };

/** Any URL that matches no route. */
export default function NotFound() {
  return (
    <StatusScreen
      code="404"
      title="This page went off the track"
      message="That link is old or mistyped. Your progress is safe."
      actions={
        <>
          <HomeLink className={statusAction.primary}>
            Go home
          </HomeLink>
          <Link href="/leaderboard" className={statusAction.secondary}>
            See the leaderboard
          </Link>
        </>
      }
    />
  );
}
