import type { Metadata } from "next";
import Link from "next/link";
import { HomeLink } from "@/components/shell/home-link";
import { StatusScreen, statusAction } from "@/components/shell/status-screen";
import { raceFonts } from "./fonts";
import "./globals.css";

export const metadata: Metadata = { title: "Page not found · progresshub" };

/** Any URL that matches no route. The app has two root layouts, so this page brings its own document. */
export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${raceFonts} h-full antialiased`}>
      <body className="min-h-full">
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
      </body>
    </html>
  );
}
